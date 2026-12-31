# PinCoin — Decisions

The record of what is decided, proposed, open and rejected. Other documents refer to open items as **OI-n**.

Status words: **CONFIRMED** (owner approved) · **PROPOSED** (recommendation, not yet approved) · **OPEN** (needs an answer) · **REJECTED** · **OUT OF SCOPE**.

## 1. Open issues

Read this first. **Blockers must be answered before the related code is written.** Closed: OI-1 (crypto price source, see D-15), OI-2 (precision, see D-11), OI-3 (dollar rate, see D-32) and OI-4 (gold/silver source, see D-33).

| ID | Level | Issue | Recommendation (PROPOSED) |
|---|---|---|---|
| OI-5 | Blocker for real users | **Email delivery.** Resend's shared `resend.dev` sender only delivers to the account owner's own address. Sending OTPs to other people needs a verified domain. (From third-party sources.) | Buy and verify a domain. Until then, OTPs are written to the server log (development only). |
| OI-6 | Before setup | **Library versions.** The scaffold pins older majors (Next.js 14, React 18, Tailwind 3, NestJS 10, Mongoose 8, Lightweight Charts 4). `npm audit` reports 48 vulnerabilities (7 critical, 22 high). Newer majors exist (Next.js 16, NestJS 12, Mongoose 9, Lightweight Charts 5). | Move to current stable majors in the setup task, then rerun `npm audit`. |
| OI-7 | Before market module | **What counts as stale.** Threshold not approved; the code draft uses 120 s. Also undecided: age since our last successful fetch, or since the provider's price timestamp. Metal markets close at weekends, so the second choice stops metal trading then. | Threshold 3 × poll interval. Crypto and FX: fetch age. Metals: provider timestamp (no trading on a closed market). |
| OI-8 | Before trading module | **Conversions that involve gold, silver or USDT.** Does the 0.5% spread apply on top of the 1% conversion fee? In which currency is the fee taken? | Mid price on both sides, 1% fee only, fee booked in Toman. |
| OI-9 | Before trading module | **Execution price.** Which price applies when the market moves between preview and confirm? | A server quote valid for 15 s; expired quotes are refused. |
| OI-10 | Before charts | **Chart details.** The chosen option included indicators, but none were named. Ranges, candle sizes, chart currency and history before launch are undecided. | MA(7) and MA(25); ranges 1D/1W/1M/1Y; Toman, with USD toggle; backfill crypto from the Nobitex history endpoint (a test on 2026-12-30 returned 400 daily BTC candles); metals show "collecting data" until a history source exists. |
| OI-11 | Before frontend | Color palette, glass strength, Persian or Latin digits, Jalali or Gregorian dates, Persian brand spelling. | See UI_UX_SPECIFICATION.md. |
| OI-12 | Before wallet module | Can users deposit and withdraw assets, or only Toman? Do the $10 / $1M limits apply to deposits and withdrawals? | Toman only; limits apply. |
| OI-13 | Before admin module | Reversing a transaction after the user has spent the received funds. | Refuse the reversal; balances never go negative. |
| OI-14 | Before any real money | Deposits and withdrawals are simulated and KYC is out of scope. No legal or licensing review has been done. Whether the chosen services accept traffic and accounts from Iran is not verified. | Do not accept real money with this MVP. |
| OI-15 | Planning | **Estimate risk.** 21 h is approved, but the approved page list has 15 pages (it was described as about 12), and chart indicators were not itemised. | Keep 21 h as the target; report overruns early. |
| OI-16 | Before release | **Nobitex terms and access.** Its API terms of use have not been reviewed. A third party reports that the docs require Iranian IP addresses; the official market-stats page does not say so. Calls from this machine worked. | Read the terms, and test from the real hosting server before choosing it. |

## 2. Confirmed decisions

### Product
| # | Decision | Reason / note |
|---|---|---|
| D-01 | Project name: **PinCoin**. | Renamed from "vero-exchange". |
| D-02 | A consumer exchange for Iranian retail users and traders, not a demo showcase. | Internal money logic is built to real-money standard. |
| D-03 | Wallet-based: Toman wallet, then buy, sell and convert. No order book. | Fits the budget. |
| D-04 | Simulated deposits and withdrawals, each needing admin approval. | No real payment gateway in the MVP. |
| D-05 | Buy, sell and convert for every asset. At least 20 assets; list chosen by the architect, owner reviews it. | |

### Money
| # | Decision |
|---|---|
| D-06 | Crypto buy/sell fee 1%. Conversion fee 1% (first 2%, then changed). |
| D-07 | Gold, silver and USDT buy/sell use a spread of 0.5% each side, with no separate fee. |
| D-08 | All fees go to the platform wallet. Fees are fixed; admins cannot edit them. |
| D-09 | Double-entry ledger. |
| D-10 | Minimum $10, maximum $1,000,000 per transaction (USD value). |
| D-11 | Toman has no decimals; crypto and USDT **8 decimals**; gold and silver **4 decimals** (troy ounce). Replaces 2 decimals, which made the $10 minimum impossible for expensive coins. |
| D-12 | Gold and silver are quoted **per troy ounce**. |
| D-13 | Insufficient balance rejects the transaction; no partial fills. |
| D-14 | Automatic failure handling, user cancel of pending requests, admin reversal. |

### Market data
| # | Decision |
|---|---|
| D-15 | Crypto and USDT: **Nobitex public market API** (replaces CoinGecko, whose free plan allows too few calls). Gold/silver: **gold-api.com** (see D-33). |
| D-16 | Updates every 30–60 s; SSE to the browser with polling fallback. |
| D-17 | **Trading is disabled when a price feed fails or is stale.** Old prices stay visible with their age. (Replaces an earlier "allow at last price" choice.) |
| D-18 | Full candlestick charts with several timeframes, using TradingView Lightweight Charts. Chart.js only if a simple chart needs it. |
| D-32 | USD→Toman rate: the **Nobitex USDT/rial market ÷ 10**, treating 1 USDT as 1 USD. It arrives in the same request as the coin prices. Note: a Nobitex outage therefore blocks all trading (FX becomes stale), not only crypto. |
| D-33 | Gold/silver: **`api.gold-api.com`**, `GET /price/XAU` and `/price/XAG`, no key, quotes in USD per troy ounce (the standard unit for the XAU/XAG codes). Its documented limit is 6 requests/second. Its terms page could not be fetched to confirm commercial use; its price history endpoint needs a key we do not have, so metal charts show "collecting data" until a history source is found (OI-10). |

### Accounts and security
| # | Decision |
|---|---|
| D-19 | Register with username, email, password; verify by 6-digit email OTP (about 5 min life, resend limited). |
| D-20 | Password: at least 8 characters, upper and lower case, and a number. |
| D-21 | Login with email and password. Access token 1 h (brief said 24 h); refresh token 30 days, rotated on each use. |
| D-22 | Tokens in HttpOnly cookies. |
| D-23 | Rate limiting (login: 5 per 15 min), password reset, session management, admin force logout. |
| D-24 | Email through Resend; OTP logged to console when no key is set. See OI-5. |
| D-25 | One admin role; first admin seeded from environment variables. |

### Interface, engineering, planning
| # | Decision |
|---|---|
| D-26 | Persian, RTL, glassmorphism, responsive. Theme follows the system; user can override. |
| D-27 | Font: Vazirmatn, with a Latin numeric font for prices. |
| D-28 | Monorepo: `apps/web` (Next.js), `apps/api` (NestJS), `packages/shared`. MongoDB with Mongoose. |
| D-29 | Docker Compose for development; configuration ready for cloud hosting. |
| D-30 | Unit, integration and Playwright E2E tests; GitHub Actions; **80%+ coverage on critical paths**. |
| D-31 | Estimate of **21 hours** of agent development time approved (first target was 12). |

## 3. Technical decisions (architect)

| # | Decision | Reason |
|---|---|---|
| T-01 | Modular monolith, one API process. | No benefit from microservices at this size. |
| T-02 | Money stored as 64-bit integers in the smallest unit, handled as `BigInt` in code; rates as Decimal128; `decimal.js` for math. | No floating-point errors. At 8 decimals a normal JavaScript number is not exact for large balances. |
| T-03 | MongoDB runs as a replica set, also in development. | Multi-document transactions require it. |
| T-04 | Stored balances are a projection of the ledger, updated in the same database transaction. | Fast reads and safe concurrency; the ledger stays the source of truth. |
| T-05 | Every money-moving request carries an idempotency key. | Prevents double execution on retry. |
| T-06 | The web app proxies `/api` to the backend, so both share one origin. | Cookies work without cross-site settings. |
| T-07 | Price providers sit behind one adapter interface. | A source can change (if gold-api.com proves unsuitable) without touching business logic. |
| T-08 | API tests run on Vitest with `unplugin-swc`, not Jest. | NestJS 12 ships as ES modules, which Jest could not load without its experimental mode. Without the SWC plugin, Vitest leaves constructor-injected dependencies `undefined`. |

## 4. Rejected alternatives

| Alternative | Why |
|---|---|
| Simulated showcase platform as the product | Owner: it is a real consumer/trader exchange. |
| Order book, limit orders, P2P | Far beyond the budget. |
| Direct balance updates without a ledger | Cannot guarantee consistency. |
| Direct purchase without a Toman wallet | Wallet model chosen. |
| Tokens in localStorage or memory only | HttpOnly cookies chosen. |
| Line chart only | Owner chose full candlesticks. |
| Chart.js for candlesticks | Lightweight Charts is built for it. |
| Manual or admin-overridden FX rate | Owner chose automatic fetching. |
| Admin-editable fees; several admin roles | Owner: fixed fees; one role. |
| Transactions at stale prices | Owner: disabled for security. |
| Gold per gram | Owner: troy ounce. |
| CoinGecko free plan | 10,000 calls a month cannot support 30–60 s updates. |
| CoinGecko paid plan | Owner chose a free source. |
| 2 decimals for crypto and metals | Smallest trade too large; big rounding losses. |

## 5. Out of scope

Limit orders and order book · P2P · referrals · other languages · native mobile apps · real payment gateway · KYC · staking, earn, lending · price alerts and notifications · withdrawal to external wallets · currencies other than Toman · fee editing · audit-log viewer · admin-created users or admin-set passwords.
