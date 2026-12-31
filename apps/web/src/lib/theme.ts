/**
 * Theme rules (D-26): follow the operating system by default, let the user override
 * with light/dark/system, and persist the choice. Kept free of React so the inline
 * head script, the provider and the tests all share one source of truth.
 */

export const THEME_STORAGE_KEY = 'pincoin-theme';
export const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_PREFERENCES: readonly ThemePreference[] = ['light', 'dark', 'system'];

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

/** 'system' resolves through the OS preference; an explicit choice always wins. */
export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): ResolvedTheme {
  if (preference === 'system') return systemPrefersDark ? 'dark' : 'light';
  return preference;
}

// Storage access throws in some privacy modes; a missing or corrupt value must never break the page.
export function readStoredTheme(storage: Pick<Storage, 'getItem'> | null | undefined): ThemePreference {
  if (!storage) return 'system';
  try {
    const value = storage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(value) ? value : 'system';
  } catch {
    return 'system';
  }
}

export function writeStoredTheme(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  preference: ThemePreference,
): void {
  if (!storage) return;
  try {
    storage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Quota or privacy-mode failure: the in-memory choice still applies to this page view.
  }
}

/**
 * The `dark` class drives the CSS variables and Tailwind's `dark:` variant;
 * `data-theme` and `color-scheme` keep native controls and scrollbars in step.
 */
export function applyResolvedTheme(
  root: Pick<HTMLElement, 'classList' | 'dataset' | 'style'>,
  resolved: ResolvedTheme,
): void {
  root.classList.toggle('dark', resolved === 'dark');
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
}

/**
 * Runs synchronously in <head> before the first paint so a saved override never
 * flashes the wrong theme. It is inlined as a string, so it repeats the storage key
 * and media query literally; tests evaluate it to keep it in step with the helpers above.
 */
export const THEME_INIT_SCRIPT =
  `(function(){` +
  `var d=false;` +
  `try{d=window.matchMedia(${JSON.stringify(DARK_MEDIA_QUERY)}).matches}catch(e){}` +
  `try{var s=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});` +
  `if(s==='dark')d=true;else if(s==='light')d=false}catch(e){}` +
  `var r=d?'dark':'light';` +
  `var e=document.documentElement;` +
  `e.classList.toggle('dark',d);e.dataset.theme=r;e.style.colorScheme=r` +
  `})();`;
