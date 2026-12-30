# PinCoin — UI/UX Specification

Persian, right-to-left, glassmorphism, dark and light (system default with manual override), Vazirmatn. Items marked **(P)** are PROPOSED (OI-11).

## 1. Page inventory (15)

| # | Page | Route | Access | Main content |
|---|---|---|---|---|
| 1 | Landing | `/` | public | hero, live price strip, features, register button |
| 2 | Register | `/register` | public | form with password rule checklist |
| 3 | Verify code | `/verify` | public | 6-digit input, resend countdown |
| 4 | Login | `/login` | public | form, forgot-password link |
| 5 | Forgot password | `/forgot-password` | public | email, then code and new password |
| 6 | Market | `/market` | public | asset table (desktop) / cards (mobile), search, type filter |
| 7 | Asset detail | `/market/[code]` | public | price header, candlestick chart, trade panel (login prompt for visitors) |
| 8 | Dashboard | `/dashboard` | user | total value, holdings, quick actions, recent activity |
| 9 | Wallet | `/wallet` | user | balances, deposit and withdraw dialogs (mock gateway), history |
| 10 | Trade | `/trade` | user | buy / sell / convert tabs |
| 11 | Profile | `/profile` | user | account, change password, sessions, theme |
| 12 | Admin overview | `/admin` | admin | statistic cards, recent activity, feed status |
| 13 | Users | `/admin/users` | admin | search, detail drawer, activate, logout, adjust |
| 14 | Transactions | `/admin/transactions` | admin | filters, approve / reject / reverse |
| 15 | Assets | `/admin/assets` | admin | enable toggle, feed state |

## 2. Navigation

- Desktop: top bar (logo, market, theme, account). Signed-in pages add a right-hand sidebar: dashboard, market, trade, wallet, profile.
- Mobile **(P)**: bottom tab bar with the same five items.
- Admin: its own sidebar; not linked for normal users.

## 3. User journeys

1. Visitor → market → asset → register → verify → dashboard.
2. New user → wallet → deposit → mock gateway → "waiting for approval" → admin approves → balance.
3. Asset → amount → preview with countdown → confirm → success with receipt.
4. Wallet → convert → choose target → preview → confirm.
5. Admin → pending queue → approve or reject.

## 4. Design system **(P)**

| Token | Dark | Light |
|---|---|---|
| Background | `#0B0F1A` with soft indigo glow | `#F4F6FB` |
| Glass surface | white 6%, blur 16px, border white 12% | white 70%, blur 16px, border black 8% |
| Text / muted | `#F1F5F9` / `#94A3B8` | `#0F172A` / `#475569` |
| Accent | `#6366F1` | `#4F46E5` |
| Metal highlight | `#D4A72C` | `#A67C00` |
| Up / down | `#22C55E` / `#EF4444` | `#15803D` / `#B91C1C` |

- Glass on cards, bars and dialogs only; tables and inputs use solid surfaces for readability. Provide a solid fallback where blur is unsupported.
- Radius 16px cards, 10px controls; 4px spacing grid.
- Brand: **PinCoin**, Persian «پین‌کوین».

## 5. RTL, numbers, dates

- `dir="rtl"`, logical CSS properties (`ms-`, `me-`, `start`, `end`).
- Charts, amounts, emails and codes are left-to-right islands.
- **(P)** Persian digits with thousands separators for display; inputs accept Persian and Latin digits. Jalali dates, Asia/Tehran.
- Toman is the primary price; USD smaller beneath. Metals are labelled «هر اونس».

## 6. Components

Price cell (value, change with arrow and sign, age), asset selector with search, amount input (max button, limits hint), trade summary with quote countdown, confirmation dialog, status badge, data table with card view on mobile, chart with range tabs, stale banner, toast.

## 7. States

| State | Behaviour |
|---|---|
| Loading | skeletons shaped like content; buttons show progress and block double clicks |
| Empty | short explanation and next action ("make your first deposit") |
| Error | Persian message from the error code, retry button |
| Success | receipt with amounts and fee; toast for minor actions |
| Stale or failed price | amber banner, last price with age, trade buttons disabled with reason |
| Disabled asset | badge, trading disabled |
| Session expired | silent refresh; otherwise login and return to the page |

## 8. Responsive and accessibility

Breakpoints: below 768 (mobile), 768–1279 (tablet), 1280+ (desktop). Test at 360, 768, 1280.
**(P)** WCAG 2.1 AA: contrast, visible focus, keyboard operation, labelled inputs, up/down never shown by color alone, `prefers-reduced-motion` respected.
