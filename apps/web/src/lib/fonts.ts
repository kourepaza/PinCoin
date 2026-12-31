import localFont from 'next/font/local';

/*
 * Fonts are self-hosted files bundled by next/font/local instead of next/font/google,
 * because Google Fonts is fetched at build time and would break offline builds.
 * D-27: Vazirmatn for the Persian UI, Inter for LTR price numerals.
 */
export const vazirmatn = localFont({
  src: '../app/fonts/Vazirmatn-wght.woff2',
  variable: '--font-vazirmatn',
  weight: '100 900',
  display: 'swap',
});

export const numericFont = localFont({
  src: '../app/fonts/Inter-latin-wght.woff2',
  variable: '--font-numeric-latin',
  weight: '100 900',
  display: 'swap',
});
