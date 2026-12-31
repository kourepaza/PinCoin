import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button } from '@/components/ui/button';

describe('Button', () => {
  it('renders a button with the default variant and forwards props', () => {
    render(
      <Button type="button" disabled>
        ثبت‌نام
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'ثبت‌نام' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('data-slot', 'button');
    expect(button.className).toContain('bg-accent');
  });

  it('applies variant and size classes', () => {
    render(
      <Button type="button" variant="outline" size="lg">
        مشاهدهٔ بازار
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'مشاهدهٔ بازار' });
    expect(button.className).toContain('border-border');
    expect(button.className).toContain('h-12');
  });

  it('asChild renders the child element with button styling', () => {
    render(
      <Button asChild>
        <a href="#market-preview">شروع کنید</a>
      </Button>,
    );

    const link = screen.getByRole('link', { name: 'شروع کنید' });
    expect(link).toHaveAttribute('href', '#market-preview');
    expect(link).toHaveAttribute('data-slot', 'button');
    expect(link.className).toContain('bg-accent');
  });
});
