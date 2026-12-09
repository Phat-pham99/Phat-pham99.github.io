import { describe, expect, it, vi } from 'vitest';
import { fetchGitHubProjects } from './useGitHubProjects';

function mockFetch(handler: (url: URL, init?: RequestInit) => Response | Promise<Response>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => handler(input as URL, init));
}

describe('fetchGitHubProjects', () => {
  it('fetches every page and preserves GitHub languages, topics, and links', async () => {
    const firstPage = Array.from({ length: 100 }, (_, index) => ({ name: `repo-${index}`, language: 'Python' }));
    const lastPage = [{ name: 'react-app', html_url: 'https://github.com/example/react-app', language: 'TypeScript', topics: ['react', 'nestjs'], description: 'App', fork: true, stargazers_count: 7 }];
    const requests: URL[] = [];
    const controller = new AbortController();
    mockFetch((url, init) => {
      requests.push(url);
      expect(init?.signal).toBe(controller.signal);
      expect(new Headers(init?.headers).get('Accept')).toBe('application/vnd.github+json');
      expect(url.pathname).toBe('/users/example/repos');
      expect(url.searchParams.get('per_page')).toBe('100');
      expect(url.searchParams.get('type')).toBe('owner');
      return Response.json(url.searchParams.get('page') === '1' ? firstPage : lastPage);
    });

    const projects = await fetchGitHubProjects('example', { signal: controller.signal });
    expect(projects).toHaveLength(101);
    expect(requests.map((url) => url.searchParams.get('page'))).toEqual(['1', '2']);
    expect(projects[100]).toEqual({
      repo: 'react-app', displayName: 'react-app', url: 'https://github.com/example/react-app',
      description: 'App', language: 'TypeScript', tech: ['react', 'nestjs'], stars: 7,
    });
    expect(projects[0]?.tech).toEqual([]);
    expect(projects[0]?.description).toBe('');
    expect(projects[0]?.stars).toBe(0);
  });

  it('handles an account with no public repositories', async () => {
    mockFetch(() => Response.json([]));
    await expect(fetchGitHubProjects('example')).resolves.toEqual([]);
  });

  it('rejects a rate-limited later page instead of returning an incomplete list', async () => {
    mockFetch((url) => url.searchParams.get('page') === '1'
      ? Response.json(Array.from({ length: 100 }, (_, index) => ({ name: `repo-${index}` })))
      : Response.json({ message: 'API rate limit exceeded' }, { status: 403 }));
    await expect(fetchGitHubProjects('example')).rejects.toThrow(/HTTP 403/);
  });

  it('rejects an invalid API response', async () => {
    mockFetch(() => Response.json({ unexpected: true }));
    await expect(fetchGitHubProjects('example')).rejects.toThrow(/Invalid GitHub repository response/);
  });

  it('forwards cancellation to the request', async () => {
    const controller = new AbortController();
    controller.abort();
    mockFetch((_url, init) => {
      init?.signal?.throwIfAborted();
      return Response.json([]);
    });
    await expect(fetchGitHubProjects('example', { signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' });
  });
});
