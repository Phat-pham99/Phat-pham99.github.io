import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchMeme } from './useMeme';
import { LOCAL_MEMES, pickLocalMeme } from '../data/memes';

function mockFetch(handler: (url: URL, init?: RequestInit) => Response | Promise<Response>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => handler(input as URL, init));
}

describe('fetchMeme', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_MEME_API_KEY', 'test-key');
  });

  it('requests a random coding meme and normalizes the payload', async () => {
    const requests: URL[] = [];
    mockFetch((url) => {
      requests.push(url);
      return Response.json({
        url: 'https://preview.redd.it/meme.jpg?auto=webp&s=abc',
        type: 'image/jpeg',
        width: 716,
        height: 801,
      });
    });

    const meme = await fetchMeme();
    const [url] = requests;
    expect(url && url.origin + url.pathname).toBe('https://api.apileague.com/retrieve-random-meme');
    expect(url?.searchParams.get('keywords')).toBe('coding');
    expect(url?.searchParams.get('api-key')).toBe('test-key');
    expect(meme).toEqual({ url: 'https://preview.redd.it/meme.jpg?auto=webp&s=abc', width: 716, height: 801 });
  });

  it('honours custom keywords and falls back to unknown dimensions', async () => {
    const requests: URL[] = [];
    mockFetch((url) => {
      requests.push(url);
      return Response.json({ url: 'https://example.com/meme.png' });
    });

    const meme = await fetchMeme({ keywords: 'python,rust' });
    expect(requests[0]?.searchParams.get('keywords')).toBe('python,rust');
    expect(meme).toEqual({ url: 'https://example.com/meme.png', width: undefined, height: undefined });
  });

  it('rejects a failed or malformed response', async () => {
    mockFetch(() => Response.json({ message: 'rate limit' }, { status: 429 }));
    await expect(fetchMeme()).rejects.toThrow(/HTTP 429/);

    mockFetch(() => Response.json({ unexpected: true }));
    await expect(fetchMeme()).rejects.toThrow(/Invalid meme API response/);
  });

  it('rejects without calling the API when no key is configured', async () => {
    vi.stubEnv('VITE_MEME_API_KEY', '');
    const fetchSpy = mockFetch(() => Response.json({ url: 'https://example.com/meme.png' }));
    await expect(fetchMeme()).rejects.toThrow(/not configured/);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('forwards cancellation to the request', async () => {
    const controller = new AbortController();
    controller.abort();
    mockFetch((_url, init) => {
      init?.signal?.throwIfAborted();
      return Response.json({});
    });
    await expect(fetchMeme({ signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('pickLocalMeme', () => {
  it('picks a bundled local meme when the random source is unavailable', () => {
    expect(LOCAL_MEMES.length).toBeGreaterThanOrEqual(1);
    for (const meme of LOCAL_MEMES) {
      expect(meme.id).toBeTruthy();
      expect(meme.width > 0 && meme.height > 0).toBe(true);
      expect(meme.alt.length).toBeGreaterThan(10);
    }
    expect(pickLocalMeme(() => 0)).toEqual(LOCAL_MEMES[0]);
    expect(pickLocalMeme(() => 0.999)).toEqual(LOCAL_MEMES[LOCAL_MEMES.length - 1]);
  });
});
