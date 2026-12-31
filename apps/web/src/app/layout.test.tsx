import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import RootLayout, { metadata, viewport } from '@/app/layout';
import { THEME_INIT_SCRIPT } from '@/lib/theme';

// next/font/local is compiled by Next.js; in unit tests we only need the CSS variable names.
vi.mock('@/lib/fonts', () => ({
  vazirmatn: { variable: 'font-vazirmatn' },
  numericFont: { variable: 'font-numeric-latin' },
}));

describe('RootLayout', () => {
  const markup = renderToStaticMarkup(
    <RootLayout>
      <p>محتوای آزمایشی</p>
    </RootLayout>,
  );

  it('renders a Persian RTL document', () => {
    expect(markup).toContain('lang="fa"');
    expect(markup).toContain('dir="rtl"');
  });

  it('wires both self-hosted fonts onto <html>', () => {
    expect(markup).toContain('font-vazirmatn');
    expect(markup).toContain('font-numeric-latin');
  });

  it('inlines the theme script in <head> before the body paints', () => {
    expect(markup).toContain(THEME_INIT_SCRIPT);
    expect(markup.indexOf(THEME_INIT_SCRIPT)).toBeLessThan(markup.indexOf('<body'));
  });

  it('wraps the page in the ThemeProvider and renders children', () => {
    expect(markup).toContain('محتوای آزمایشی');
    expect(markup).toContain('<body');
  });

  it('exposes Persian metadata and theme colours', () => {
    expect(metadata.title).toEqual({ default: 'پین‌کوین | صرافی دیجیتال', template: '%s | پین‌کوین' });
    expect(typeof metadata.description).toBe('string');
    expect(metadata.description).toContain('پین‌کوین');
    expect(viewport.themeColor).toEqual([
      { media: '(prefers-color-scheme: light)', color: '#f4f6fb' },
      { media: '(prefers-color-scheme: dark)', color: '#0b0f1a' },
    ]);
  });
});
