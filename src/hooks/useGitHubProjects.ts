import { useEffect, useState } from 'react';
import { SITE } from '../data/site';

/** Subset of the GitHub REST repository payload that the UI reads. */
interface GitHubRepository {
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count?: number;
}

export interface GitHubProject {
  repo: string;
  displayName: string;
  url: string;
  description: string;
  language: string | null;
  tech: string[];
  stars: number;
}

export interface GitHubProjectsState {
  status: 'loading' | 'ready' | 'error';
  projects: GitHubProject[];
}

const USERNAME = new URL(SITE.github).pathname.split('/').filter(Boolean)[0] ?? '';
const PAGE_SIZE = 100;
let cache: GitHubProjectsState | null = null;

export async function fetchGitHubProjects(username: string, { signal }: { signal?: AbortSignal } = {}) {
  const projects: GitHubProject[] = [];

  for (let page = 1; ; page += 1) {
    const url = new URL(`https://api.github.com/users/${encodeURIComponent(username)}/repos`);
    url.search = new URLSearchParams({ type: 'owner', sort: 'updated', per_page: String(PAGE_SIZE), page: String(page) }).toString();
    const response = await fetch(url, {
      signal,
      headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
    });
    if (!response.ok) throw new Error(`GitHub projects unavailable (HTTP ${response.status}).`);
    const repositories: unknown = await response.json();
    if (!Array.isArray(repositories)) throw new Error('Invalid GitHub repository response.');

    projects.push(...(repositories as GitHubRepository[]).map((repository) => ({
      repo: repository.name,
      displayName: repository.name,
      url: repository.html_url,
      description: repository.description || '',
      language: repository.language || null,
      tech: repository.topics || [],
      stars: repository.stargazers_count ?? 0,
    })));

    if (repositories.length < PAGE_SIZE) return projects;
  }
}

export default function useGitHubProjects() {
  const [state, setState] = useState<GitHubProjectsState>(cache ?? { status: 'loading', projects: [] });

  useEffect(() => {
    if (cache) {
      setState(cache);
      return;
    }
    const controller = new AbortController();
    fetchGitHubProjects(USERNAME, { signal: controller.signal })
      .then((projects) => {
        if (controller.signal.aborted) return;
        cache = { status: 'ready', projects };
        setState(cache);
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'error', projects: [] });
      });

    return () => controller.abort();
  }, []);

  return state;
}
