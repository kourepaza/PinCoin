import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { InlineScript } from '@/components/inline-script';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { numericFont, vazirmatn } from '@/lib/fonts';
import { THEME_INIT_SCRIPT } from '@/lib/theme';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'پین‌کوین | صرافی دیجیتال', template: '%s | پین‌کوین' },
  description:
    'صرافی دیجیتال پین‌کوین — خرید، فروش و تبدیل رمزارز، طلا و نقره با کیف پول تومانی.',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f6fb' },
    { media: '(prefers-color-scheme: dark)', color: '#0b0f1a' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="fa"
      dir="rtl"
      suppressHydrationWarning
      className={`${vazirmatn.variable} ${numericFont.variable}`}
    >
      <head>
        {/* Applies the saved/system theme before first paint (D-26). */}
        <InlineScript html={THEME_INIT_SCRIPT} />
      </head>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
