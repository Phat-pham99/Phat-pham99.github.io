import { useCallback, useEffect, useState } from 'react';
import { pickLocalMeme, type BundledMeme } from '../data/memes';

const API = 'https://api.apileague.com/retrieve-random-meme';

export interface RemoteMeme {
  url: string;
  width?: number;
  height?: number;
}

export type DisplayMeme = (RemoteMeme & { alt: string }) | BundledMeme;

export type MemeState =
  | { status: 'loading'; meme: null; source: 'api' }
  | { status: 'ready'; meme: DisplayMeme; source: 'api' | 'fallback' };

export async function fetchMeme(
  { keywords = 'coding', signal }: { keywords?: string; signal?: AbortSignal } = {},
): Promise<RemoteMeme> {
  const apiKey = import.meta.env.VITE_MEME_API_KEY;
  if (!apiKey) throw new Error('Meme API key is not configured.');
  const url = new URL(API);
  url.searchParams.set('keywords', keywords);
  url.searchParams.set('api-key', apiKey);
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Meme API unavailable (HTTP ${response.status}).`);
  const raw = (await response.json()) as { url?: unknown; width?: unknown; height?: unknown } | null;
  if (typeof raw?.url !== 'string' || !raw.url) throw new Error('Invalid meme API response.');
  return {
    url: raw.url,
    width: Number(raw.width) || undefined,
    height: Number(raw.height) || undefined,
  };
}

export default function useMeme() {
  const [state, setState] = useState<MemeState>({ status: 'loading', meme: null, source: 'api' });

  const useLocal = useCallback(() => {
    setState((current) => (current.source === 'fallback' ? current : { status: 'ready', meme: pickLocalMeme(), source: 'fallback' }));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchMeme({ signal: controller.signal })
      .then((meme) => {
        if (!controller.signal.aborted) setState({ status: 'ready', meme: { ...meme, alt: 'Random coding meme fetched from the meme API.' }, source: 'api' });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'ready', meme: pickLocalMeme(), source: 'fallback' });
      });

    return () => controller.abort();
  }, []);

  return { ...state, useLocal };
}
