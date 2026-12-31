import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  ShieldCheck,
  Sparkles,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface SamplePrice {
  code: string;
  name: string;
  /** Latin digits in an LTR island, as prices are shown (D-27, UI_UX_SPECIFICATION.md §5). */
  toman: string;
  change: string;
  direction: 'up' | 'down';
}

// Placeholder figures for the skeleton only; live market data arrives in T3 and T7.
const SAMPLE_PRICES: readonly SamplePrice[] = [
  { code: 'BTC', name: 'بیت‌کوین', toman: '4,582,300,000', change: '+2.41%', direction: 'up' },
  { code: 'USDT', name: 'تتر', toman: '987,500', change: '-0.12%', direction: 'down' },
  { code: 'XAU', name: 'طلای هر اونس', toman: '312,450,000', change: '+0.85%', direction: 'up' },
  { code: 'XAG', name: 'نقره هر اونس', toman: '3,870,000', change: '-0.40%', direction: 'down' },
];

interface Feature {
  icon: LucideIcon;
  title: string;
  body: string;
}

const FEATURES: readonly Feature[] = [
  {
    icon: Wallet,
    title: 'کیف پول تومانی',
    body: 'واریز و برداشت شبیه‌سازی‌شده با تأیید مدیر؛ هر تغییر موجودی در دفتر دوبل ثبت می‌شود.',
  },
  {
    icon: Activity,
    title: 'قیمت زندهٔ بازار',
    body: 'به‌روزرسانی هر ۳۰ تا ۶۰ ثانیه؛ اگر قیمت کهنه شود، معامله برای امنیت متوقف می‌شود.',
  },
  {
    icon: ShieldCheck,
    title: 'کارمزد شفاف',
    body: '۱٪ برای معاملات رمزارز و تبدیل؛ ۰٫۵٪ اسپرد در هر طرف برای طلا، نقره و تتر.',
  },
];

/** Skeleton placeholder landing page (full design is T7.1+). All copy is Persian, RTL. */
export default function HomePage() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 sm:px-6">
      <header className="glass sticky top-3 z-10 mt-3 flex items-center justify-between gap-3 rounded-card px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid size-9 place-items-center rounded-control bg-accent text-accent-foreground shadow-sm"
          >
            <Coins className="size-5" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-base font-bold">پین‌کوین</span>
            <span
              dir="ltr"
              className="text-start font-numeric text-[10px] font-medium tracking-wide text-muted-foreground"
            >
              PinCoin
            </span>
          </span>
        </div>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 flex-col gap-12 pb-10 pt-10 sm:gap-16 sm:pt-14">
        <section className="grid items-center gap-8 md:grid-cols-[1.05fr_0.95fr]">
          <div className="flex flex-col items-start gap-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-glass-border bg-glass px-3 py-1 text-xs font-medium text-muted-foreground">
              <Sparkles className="size-3.5 text-accent" aria-hidden="true" />
              پیش‌نمایش نسخهٔ آزمایشی
            </span>
            <h1 className="text-balance text-3xl font-extrabold leading-[1.3] sm:text-4xl xl:text-5xl">
              صرافی دیجیتال <span className="text-accent">پین‌کوین</span>
            </h1>
            <p className="max-w-xl text-pretty text-base leading-8 text-muted-foreground">
              خرید، فروش و تبدیل رمزارز، طلا و نقره با کیف پول تومانی، قیمت زنده و کارمزد شفاف —
              همه در یک‌جا و به‌صورت فارسی.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <a href="#market-preview">شروع کنید</a>
              </Button>
              <Button asChild variant="outline" size="lg">
                <a href="#features">دربارهٔ پین‌کوین</a>
              </Button>
            </div>
          </div>

          <section
            id="market-preview"
            aria-labelledby="market-preview-title"
            className="glass scroll-mt-24 rounded-card p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="market-preview-title" className="text-sm font-bold">
                بازار
              </h2>
              <span className="text-xs text-muted-foreground">ارقام نمایشی</span>
            </div>
            <ul className="mt-3 divide-y divide-border">
              {SAMPLE_PRICES.map((price) => {
                const isUp = price.direction === 'up';
                const ChangeIcon = isUp ? ArrowUpRight : ArrowDownLeft;
                return (
                  <li key={price.code} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-3">
                      <span
                        dir="ltr"
                        className="grid size-10 place-items-center rounded-control border border-border bg-surface-solid font-numeric text-xs font-bold"
                      >
                        {price.code}
                      </span>
                      <span className="text-sm font-semibold">{price.name}</span>
                    </div>
                    <div className="flex flex-col items-end text-end">
                      <span className="text-sm font-bold">
                        <span dir="ltr" className="inline-block font-numeric tabular-nums">
                          {price.toman}
                        </span>
                        <span className="ms-1 text-xs font-normal text-muted-foreground">تومان</span>
                      </span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 text-xs font-semibold',
                          isUp ? 'text-up' : 'text-down',
                        )}
                      >
                        <ChangeIcon className="size-3.5" aria-hidden="true" />
                        {/* Arrow and sign carry the direction, not colour alone (§8). */}
                        <span className="sr-only">{isUp ? 'افزایش' : 'کاهش'}</span>
                        <span dir="ltr" className="font-numeric tabular-nums">
                          {price.change}
                        </span>
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </section>

        <section id="features" aria-labelledby="features-title" className="scroll-mt-24">
          <h2 id="features-title" className="mb-4 text-xl font-bold sm:text-2xl">
            چرا پین‌کوین؟
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <article key={title} className="glass rounded-card p-5">
                <span
                  aria-hidden="true"
                  className="grid size-10 place-items-center rounded-control bg-accent/10 text-accent"
                >
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-4 text-base font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">{body}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="pb-6 text-center text-xs leading-6 text-muted-foreground">
        نسخهٔ آزمایشی پین‌کوین — معاملات و واریزها شبیه‌سازی‌شده‌اند و پول واقعی پذیرفته نمی‌شود.
      </footer>
    </div>
  );
}
