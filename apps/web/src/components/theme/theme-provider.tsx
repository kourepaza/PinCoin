'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  applyResolvedTheme,
  DARK_MEDIA_QUERY,
  readStoredTheme,
  resolveTheme,
  THEME_STORAGE_KEY,
  writeStoredTheme,
  type ResolvedTheme,
  type ThemePreference,
} from '@/lib/theme';

interface ThemeContextValue {
  /** The user's choice: light, dark, or follow the operating system. */
  theme: ThemePreference;
  /** What is actually shown right now after resolving 'system'. */
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/** Same-tab signal: `storage` events only reach other tabs. */
const THEME_CHANGE_EVENT = 'pincoin-theme-change';

function subscribeTheme(callback: () => void): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === THEME_STORAGE_KEY) callback();
  };
  window.addEventListener('storage', handleStorage);
  window.addEventListener(THEME_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(THEME_CHANGE_EVENT, callback);
  };
}

function subscribeSystemTheme(callback: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => {};
  const media = window.matchMedia(DARK_MEDIA_QUERY);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

const getStoredPreference = () => readStoredTheme(window.localStorage);
const getSystemDark = () =>
  typeof window.matchMedia === 'function' && window.matchMedia(DARK_MEDIA_QUERY).matches;

// The server cannot know either value; these snapshots are only used for SSR and
// hydration, and the inline head script already set the right theme before paint.
const getServerPreference = (): ThemePreference => 'system';
const getServerSystemDark = () => false;

/**
 * D-26: system by default, manual override persisted in localStorage.
 * Both inputs are external stores, read through useSyncExternalStore so every tab and
 * live OS theme changes stay in sync without setting state inside an effect.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribeTheme, getStoredPreference, getServerPreference);
  const systemDark = useSyncExternalStore(subscribeSystemTheme, getSystemDark, getServerSystemDark);
  const resolvedTheme = resolveTheme(theme, systemDark);

  useEffect(() => {
    applyResolvedTheme(document.documentElement, resolvedTheme);
  }, [resolvedTheme]);

  const setTheme = useCallback((next: ThemePreference) => {
    writeStoredTheme(window.localStorage, next);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }, []);

  const value = useMemo(
    () => ({ theme, resolvedTheme, setTheme }),
    [theme, resolvedTheme, setTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
