import { useEffect, useState } from 'react';

const API = 'https://gitconnected.com/api/v1/portfolio/phat-pham99';

/** Subset of the gitconnected portfolio payload that the UI reads. */
interface RawProfile {
  network?: string;
  username?: string;
  url?: string;
}

interface RawBasics {
  name?: string;
  label?: string;
  image?: string;
  email?: string;
  url?: string;
  summary?: string;
  location?: { city?: string };
  profiles?: RawProfile[];
}

interface RawWork {
  name?: string;
  company?: string;
  position?: string;
  url?: string;
  website?: string;
  startDate?: string;
  endDate?: string;
  isCurrentRole?: boolean;
  location?: string;
  summary?: string;
  highlights?: unknown;
}

interface RawSkill {
  name?: string;
  level?: string;
  rating?: number;
  keywords?: string[];
}

interface RawLanguage {
  language?: string;
  fluency?: string;
}

interface RawProject {
  name?: string;
  displayName?: string;
  githubUrl?: string;
  repositoryUrl?: string;
  url?: string;
  summary?: string;
  description?: string;
  primaryLanguage?: string | null;
  languages?: string[];
  keywords?: string[];
}

interface RawPortfolio {
  basics?: RawBasics;
  work?: RawWork[];
  skills?: RawSkill[];
  languages?: RawLanguage[];
  projects?: RawProject[];
}

export type Basics = ReturnType<typeof normalizeBasics>;
export type Work = ReturnType<typeof normalizeWork>;
export type Skill = ReturnType<typeof normalizeSkill>;
export type SpokenLanguage = ReturnType<typeof normalizeLanguage>;
export type PortfolioProject = ReturnType<typeof normalizeProject>;

export interface Portfolio {
  basics: Basics;
  work: Work[];
  skills: Skill[];
  languages: SpokenLanguage[];
  projects: PortfolioProject[];
}

export type PortfolioState =
  | { status: 'loading' | 'error'; data: null; live: false }
  | { status: 'ready'; data: Portfolio; live: true };

let cache: PortfolioState | null = null;

const LEVEL_MAP: Record<string, number> = {
  Beginner: 40,
  Intermediate: 65,
  Advanced: 85,
  Expert: 95,
  Master: 100,
};

const FLUENCY_MAP: Record<string, number> = {
  Native: 100,
  'Native or bilingual': 100,
  Advanced: 85,
  Intermediate: 60,
  Basic: 30,
  Elementary: 15,
};

function cleanProfileUrl(profile: RawProfile) {
  const url = profile.url || '';
  const username = profile.username || '';
  if (url.includes('linkedin.com/in/https://') || url.includes('twitter.com/https://') || url.includes('x.com/https://')) {
    return username.startsWith('http') ? username : url;
  }
  return url || username;
}

function normalizeBasics(b: RawBasics) {
  return {
    name: b.name || '',
    label: b.label || '',
    image: b.image || '',
    email: b.email || '',
    url: b.url || '',
    summary: b.summary || '',
    location: b.location?.city || '',
    profiles: (b.profiles || []).map((p) => ({
      network: p.network || '',
      username: p.username || '',
      url: cleanProfileUrl(p),
    })),
  };
}

function normalizeWork(w: RawWork) {
  return {
    company: w.name || w.company || '',
    position: w.position || '',
    website: w.url || w.website || '',
    startDate: w.startDate || '',
    endDate: w.endDate || '',
    isCurrentRole: !!w.isCurrentRole,
    location: w.location || '',
    summary: w.summary || '',
    highlights: Array.isArray(w.highlights) ? (w.highlights as string[]) : [],
  };
}

function normalizeSkill(s: RawSkill) {
  return {
    name: s.name || '',
    level: s.level || '',
    value: LEVEL_MAP[s.level ?? ''] || (s.rating ? Math.min(100, Math.round((s.rating / 5) * 100)) : 0),
    rating: s.rating || 0,
    keywords: s.keywords || [],
  };
}

function normalizeLanguage(l: RawLanguage) {
  return {
    name: l.language || '',
    fluency: l.fluency || '',
    value: FLUENCY_MAP[l.fluency ?? ''] || 0,
    color: 'mem',
  };
}

function normalizeProject(p: RawProject) {
  return {
    repo: p.name || '',
    displayName: p.displayName || p.name || '',
    url: p.githubUrl || p.repositoryUrl || p.url || '',
    description: p.summary || p.description || '',
    language: p.primaryLanguage || null,
    languages: p.languages || [],
    tech: p.keywords || [],
  };
}

export default function usePortfolio() {
  const [state, setState] = useState<PortfolioState>(cache ?? { status: 'loading', data: null, live: false });

  useEffect(() => {
    if (cache) return;
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch(API, { signal: controller.signal });
        if (!res.ok) throw new Error(`${res.status}`);
        const raw = (await res.json()) as RawPortfolio;
        const data: Portfolio = {
          basics: normalizeBasics(raw.basics || {}),
          work: (raw.work || []).map(normalizeWork),
          skills: (raw.skills || []).map(normalizeSkill),
          languages: (raw.languages || []).map(normalizeLanguage),
          projects: (raw.projects || []).map(normalizeProject),
        };
        cache = { status: 'ready', data, live: true };
        setState(cache);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        cache = { status: 'error', data: null, live: false };
        setState(cache);
      }
    })();
    return () => controller.abort();
  }, []);

  return state;
}
