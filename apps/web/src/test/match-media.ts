import { vi } from 'vitest';

export const DARK_QUERY = '(prefers-color-scheme: dark)';

export interface MatchMediaController {
  /** Changes the simulated OS preference and notifies `change` listeners. */
  setMatches: (matches: boolean) => void;
}

type ChangeListener = (event: MediaQueryListEvent) => void;

/**
 * jsdom does not implement window.matchMedia. This fake covers what ThemeProvider
 * uses — `matches` and the `change` event — so OS theme changes can be simulated.
 */
export function installMatchMedia(initialMatches: boolean): MatchMediaController {
  let matches = initialMatches;
  const listeners = new Set<ChangeListener>();

  const mediaQueryList = {
    get matches() {
      return matches;
    },
    media: DARK_QUERY,
    onchange: null,
    addEventListener(type: string, listener: ChangeListener) {
      if (type === 'change') listeners.add(listener);
    },
    removeEventListener(type: string, listener: ChangeListener) {
      if (type === 'change') listeners.delete(listener);
    },
    addListener() {},
    removeListener() {},
    dispatchEvent() {
      return true;
    },
  };

  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => {
      if (query !== DARK_QUERY) {
        throw new Error(`Unexpected media query in test: ${query}`);
      }
      return mediaQueryList as unknown as MediaQueryList;
    }),
  );

  return {
    setMatches(next: boolean) {
      matches = next;
      const event = { matches: next, media: DARK_QUERY } as MediaQueryListEvent;
      for (const listener of listeners) listener(event);
    },
  };
}
