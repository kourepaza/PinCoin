import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider, useTheme } from '@/components/theme/theme-provider';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { THEME_STORAGE_KEY } from '@/lib/theme';
import { installMatchMedia, type MatchMediaController } from '@/test/match-media';

function ThemeHarness() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  return (
    <div>
      <output data-testid="preference">{theme}</output>
      <output data-testid="resolved">{resolvedTheme}</output>
      <button type="button" onClick={() => setTheme('light')}>
        set-light
      </button>
      <button type="button" onClick={() => setTheme('dark')}>
        set-dark
      </button>
      <button type="button" onClick={() => setTheme('system')}>
        set-system
      </button>
    </div>
  );
}

const html = () => document.documentElement;

describe('ThemeProvider (D-26)', () => {
  let media: MatchMediaController;

  beforeEach(() => {
    window.localStorage.clear();
    html().className = '';
    delete html().dataset.theme;
    html().style.colorScheme = '';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('follows the system preference by default and applies it to <html>', async () => {
    media = installMatchMedia(true);
    render(
      <ThemeProvider>
        <ThemeHarness />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('preference')).toHaveTextContent('system');
    await waitFor(() => expect(html()).toHaveClass('dark'));
    expect(html().dataset.theme).toBe('dark');
    expect(html().style.colorScheme).toBe('dark');
    expect(screen.getByTestId('resolved')).toHaveTextContent('dark');
    // Nothing stored yet: the default is system, not an explicit choice.
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it('stays light when the system prefers light', async () => {
    installMatchMedia(false);
    render(
      <ThemeProvider>
        <ThemeHarness />
      </ThemeProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('resolved')).toHaveTextContent('light'));
    expect(html()).not.toHaveClass('dark');
    expect(html().dataset.theme).toBe('light');
  });

  it('tracks live OS changes while the preference is system', async () => {
    media = installMatchMedia(false);
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );
    await waitFor(() => expect(html()).not.toHaveClass('dark'));

    act(() => media.setMatches(true));
    await waitFor(() => expect(html()).toHaveClass('dark'));
    expect(html().dataset.theme).toBe('dark');

    act(() => media.setMatches(false));
    await waitFor(() => expect(html()).not.toHaveClass('dark'));
    expect(html().dataset.theme).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it('persists a manual override and applies it immediately', async () => {
    media = installMatchMedia(true);
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );
    await waitFor(() => expect(html()).toHaveClass('dark'));

    fireEvent.click(screen.getByRole('button', { name: 'روشن' }));

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    await waitFor(() => expect(html()).not.toHaveClass('dark'));
    expect(html().dataset.theme).toBe('light');
    expect(screen.getByRole('button', { name: 'روشن' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'تاریک' })).toHaveAttribute('aria-pressed', 'false');

    // The OS changing its mind must not override an explicit choice.
    act(() => media.setMatches(false));
    act(() => media.setMatches(true));
    await waitFor(() => expect(html()).not.toHaveClass('dark'));
  });

  it('restores a stored override on load, even when the system is the opposite', async () => {
    installMatchMedia(false);
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    render(
      <ThemeProvider>
        <ThemeHarness />
      </ThemeProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('preference')).toHaveTextContent('dark'));
    expect(html()).toHaveClass('dark');
    expect(html().dataset.theme).toBe('dark');
  });

  it('selecting «سیستم» persists system and resumes following the OS', async () => {
    media = installMatchMedia(false);
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );
    await waitFor(() => expect(html()).toHaveClass('dark'));

    fireEvent.click(screen.getByRole('button', { name: 'سیستم' }));

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('system');
    await waitFor(() => expect(html()).not.toHaveClass('dark'));

    act(() => media.setMatches(true));
    await waitFor(() => expect(html()).toHaveClass('dark'));
  });

  it('treats an unknown stored value as system', async () => {
    installMatchMedia(true);
    window.localStorage.setItem(THEME_STORAGE_KEY, 'sepia');
    render(
      <ThemeProvider>
        <ThemeHarness />
      </ThemeProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('preference')).toHaveTextContent('system'));
    await waitFor(() => expect(html()).toHaveClass('dark'));
  });

  it('follows a preference change made in another tab', async () => {
    installMatchMedia(false);
    render(
      <ThemeProvider>
        <ThemeHarness />
      </ThemeProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('preference')).toHaveTextContent('system'));

    act(() => {
      window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
      window.dispatchEvent(new StorageEvent('storage', { key: THEME_STORAGE_KEY }));
    });

    await waitFor(() => expect(screen.getByTestId('preference')).toHaveTextContent('dark'));
    expect(html()).toHaveClass('dark');
  });

  it('throws a clear error when useTheme is used outside the provider', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<ThemeHarness />)).toThrow('useTheme must be used within a ThemeProvider');
    consoleError.mockRestore();
  });
});

describe('ThemeToggle', () => {
  beforeEach(() => {
    window.localStorage.clear();
    html().className = '';
    delete html().dataset.theme;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the three Persian options with the current one pressed', async () => {
    installMatchMedia(false);
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );

    const group = screen.getByRole('group', { name: 'حالت نمایش' });
    expect(group).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'روشن' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'تاریک' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'سیستم' })).toBeInTheDocument();

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'سیستم' })).toHaveAttribute('aria-pressed', 'true'),
    );
  });
});
