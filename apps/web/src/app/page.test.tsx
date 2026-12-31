import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HomePage from '@/app/page';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { THEME_STORAGE_KEY } from '@/lib/theme';
import { installMatchMedia } from '@/test/match-media';

const html = () => document.documentElement;

function renderPage() {
  return render(
    <ThemeProvider>
      <HomePage />
    </ThemeProvider>,
  );
}

describe('HomePage placeholder', () => {
  beforeEach(() => {
    window.localStorage.clear();
    html().className = '';
    delete html().dataset.theme;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the Persian brand and placeholder copy', () => {
    installMatchMedia(false);
    renderPage();

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('صرافی دیجیتال پین‌کوین');
    expect(screen.getAllByText('پین‌کوین').length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: 'شروع کنید' })).toHaveAttribute('href', '#market-preview');
    expect(screen.getByText(/پول واقعی پذیرفته نمی‌شود/)).toBeInTheDocument();
  });

  it('renders sample prices as LTR numeric islands with the currency outside them', () => {
    installMatchMedia(false);
    renderPage();

    const btc = screen.getByText('4,582,300,000');
    expect(btc).toHaveAttribute('dir', 'ltr');
    expect(btc).toHaveClass('font-numeric');

    const change = screen.getByText('+2.41%');
    expect(change).toHaveAttribute('dir', 'ltr');

    // Direction is conveyed by text as well as colour (UI_UX_SPECIFICATION.md §8).
    expect(screen.getAllByText('افزایش').length).toBeGreaterThan(0);
    expect(screen.getAllByText('کاهش').length).toBeGreaterThan(0);
    expect(screen.getAllByText('تومان').length).toBe(4);
  });

  it('labels metals per troy ounce', () => {
    installMatchMedia(false);
    renderPage();

    expect(screen.getByText('طلای هر اونس')).toBeInTheDocument();
    expect(screen.getByText('نقره هر اونس')).toBeInTheDocument();
  });

  it('toggles the theme from the page and persists the choice', async () => {
    installMatchMedia(false);
    renderPage();

    const group = screen.getByRole('group', { name: 'حالت نمایش' });
    fireEvent.click(within(group).getByRole('button', { name: 'تاریک' }));

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    await waitFor(() => expect(html()).toHaveClass('dark'));
    expect(within(group).getByRole('button', { name: 'تاریک' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
