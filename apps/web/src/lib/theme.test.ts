import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyResolvedTheme,
  isThemePreference,
  readStoredTheme,
  resolveTheme,
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
  writeStoredTheme,
} from '@/lib/theme';
import { installMatchMedia } from '@/test/match-media';

function fakeStorage(initial: Record<string, string> = {}, failOn?: 'get' | 'set') {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => {
      if (failOn === 'get') throw new Error('storage unavailable');
      return data.get(key) ?? null;
    },
    setItem: (key: string, value: string) => {
      if (failOn === 'set') throw new Error('quota exceeded');
      data.set(key, value);
    },
  };
}

describe('theme helpers', () => {
  it('resolves system through the OS preference and keeps explicit choices', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('light', true)).toBe('light');
  });

  it('recognises only the three supported preferences', () => {
    expect(isThemePreference('light')).toBe(true);
    expect(isThemePreference('dark')).toBe(true);
    expect(isThemePreference('system')).toBe(true);
    expect(isThemePreference('blue')).toBe(false);
    expect(isThemePreference(null)).toBe(false);
  });

  it('reads a stored preference and falls back to system when missing, invalid or unreadable', () => {
    expect(readStoredTheme(fakeStorage({ [THEME_STORAGE_KEY]: 'dark' }))).toBe('dark');
    expect(readStoredTheme(fakeStorage())).toBe('system');
    expect(readStoredTheme(fakeStorage({ [THEME_STORAGE_KEY]: 'sepia' }))).toBe('system');
    expect(readStoredTheme(fakeStorage({}, 'get'))).toBe('system');
    expect(readStoredTheme(null)).toBe('system');
  });

  it('writes the preference and survives storage failures', () => {
    const storage = fakeStorage();
    writeStoredTheme(storage, 'light');
    expect(storage.data.get(THEME_STORAGE_KEY)).toBe('light');

    expect(() => writeStoredTheme(fakeStorage({}, 'set'), 'dark')).not.toThrow();
    expect(() => writeStoredTheme(null, 'dark')).not.toThrow();
  });

  it('applies the resolved theme to the root element', () => {
    const root = document.createElement('html');

    applyResolvedTheme(root, 'dark');
    expect(root).toHaveClass('dark');
    expect(root.dataset.theme).toBe('dark');
    expect(root.style.colorScheme).toBe('dark');

    applyResolvedTheme(root, 'light');
    expect(root).not.toHaveClass('dark');
    expect(root.dataset.theme).toBe('light');
    expect(root.style.colorScheme).toBe('light');
  });
});

describe('THEME_INIT_SCRIPT (inline head script)', () => {
  const root = () => document.documentElement;

  beforeEach(() => {
    window.localStorage.clear();
    root().classList.remove('dark');
    delete root().dataset.theme;
    root().style.colorScheme = '';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function runScript() {
    // The script is an IIFE string inlined into the HTML; evaluate it as the browser would.
    new Function(THEME_INIT_SCRIPT)();
  }

  it('uses the OS preference when nothing is stored', () => {
    installMatchMedia(true);
    runScript();
    expect(root()).toHaveClass('dark');
    expect(root().dataset.theme).toBe('dark');
    expect(root().style.colorScheme).toBe('dark');
  });

  it('honours a stored override over the OS preference', () => {
    installMatchMedia(true);
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    runScript();
    expect(root()).not.toHaveClass('dark');
    expect(root().dataset.theme).toBe('light');
  });

  it('treats an unknown stored value as system', () => {
    installMatchMedia(false);
    window.localStorage.setItem(THEME_STORAGE_KEY, 'bogus');
    runScript();
    expect(root()).not.toHaveClass('dark');
    expect(root().dataset.theme).toBe('light');
  });
});
