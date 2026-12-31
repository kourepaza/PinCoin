# PinCoin — System Architecture

A modular monolith. Decisions T-01 to T-07 and open items are in [DECISIONS.md](DECISIONS.md).

## 1. Overview

```
Browser ──HTTPS──> Next.js (apps/web) ──/api proxy──> NestJS (apps/api) ──> MongoDB (replica set)
   ▲                                                      │
   └──────────────── SSE price stream ────────────────────┤
                                                          ├──> crypto / metals / FX price APIs
                                                          └──> Resend (email)
```

| Part | Responsibility |
|---|---|
| `apps/web` | Pages, forms, charts, RTL and themes. Displays values; **never calculates money that gets stored**. |
| `apps/api` | All business rules, authentication, ledger, price collection. |
| `packages/shared` | Types, enums and constants used by both. |

`packages/shared` currently exports TypeScript source. The API cannot run that in production, so the setup task must build it to JavaScript with type declarations. Its draft constants and types must be aligned with BUSINESS_RULES.md (statuses `rejected`, types `adjustment` and `reversal`, stale threshold).

## 2. Frontend

- Next.js App Router, TypeScript, Tailwind, shadcn/ui.
- Server state with TanStack Query; forms with React Hook Form and Zod.
- Charts with Lightweight Charts.
- Route groups: `(public)`, `(app)` (signed in), `(admin)`. The server enforces access; route guards only improve the experience.

## 3. Backend modules

| Module | Owns | May call |
|---|---|---|
| `auth` | register, OTP, login, tokens, sessions, password reset | users, mail |
| `users` | user records, activation | — |
| `mail` | Resend adapter, console fallback | — |
| `market` | providers, poller, latest prices, candles, feed state, SSE | assets |
| `assets` | asset list, decimals, enabled flag | — |
| `ledger` | accounts, entries, balances. **The only code that changes a balance.** | — |
| `trading` | quotes, buy, sell, convert, fee rules | ledger, market, assets |
| `wallet` | deposits, withdrawals, cancel, history | ledger, market |
| `admin` | admin endpoints, statistics, adjustments, reversals, audit | the modules above |

## 4. Market data

1. A scheduled job polls each source on its own interval (configurable).
2. Providers implement one interface: `fetch(): { assetCode, priceUsd, sourceTime }[]`. FX returns `R`.
3. Each result is validated: positive number, known asset. **(P)** A jump of more than 20% since the previous value is rejected and marks the feed failed.
4. Save latest price, update candles, publish to SSE subscribers. The 24 h change comes from the provider, or is computed from candles.
5. Feed state is computed from age (OI-7). Trading checks it on the server at execution time.

**Metals source:** `api.gold-api.com`, `GET /price/XAU` and `GET /price/XAG` (no key, quotes USD per troy ounce, documented limit 6 requests/second). Its price history needs a key we do not have, so metal candles start from launch with no backfill (OI-10).

**Crypto source:** Nobitex `GET /market/stats` (public, no key, documented limit 20 requests a minute). One request lists all coins in `srcCurrency` with `dstCurrency=usdt,rls`; use the `latest` price and `dayChange`. An unknown symbol fails the whole request, so validate the asset list at startup. Rial values ÷ 10 give Toman. The `usdt-rls` latest ÷ 10 is `R` (the USD→Toman rate, 1 USDT = 1 USD). Because both come from one request, a Nobitex failure marks crypto and FX stale together. History: `GET /market/udf/history`.

**Candles.** Each poll updates the open 5-minute candle; 1-hour and 1-day candles are updated the same way. Candles are stored in USD with the FX rate at that time, so both currencies can be drawn. Chart ranges: OI-10. History before launch: crypto from the Nobitex history endpoint; metals need a source (OI-10).

**SSE.** `GET /api/v1/market/stream` sends the price snapshot on connect and after each update, plus a heartbeat. The browser falls back to polling every 30 s. The proxy must not buffer this route.

A single API instance runs the poller. Running several instances would need a job lock and a shared pub/sub; out of MVP.

## 5. Financial engine

Trade execution:

```
1. Validate request; look up idempotency key (return the stored result if found).
2. Load quote; check owner, expiry, unused; check asset enabled and feeds fresh.
3. Start a MongoDB transaction:
     a. insert the transaction record (unique idempotency key)
     b. for each balance that decreases: update only if balance >= amount, else abort
     c. apply other balance changes
     d. insert ledger entries; assert they balance per asset
     e. mark quote used
4. Commit. Retry on transient write conflict (max 3). On failure record a failed transaction.
```

Rules: amounts are 64-bit integers; math uses `decimal.js`; rounding follows BUSINESS_RULES.md §3; approval, cancel and reversal change state with a conditional update on the current status, so they happen once.

A scheduled integrity check **(P)** compares balances with ledger sums and logs an error on any difference.

## 6. Authentication

- Access token: JWT, 1 h, carries user id, role, session id.
- Refresh token: random 256-bit value, 30 days, stored only as a hash, rotated on use. Reuse of an old one ends the session.
- Each request checks that the session and user are still active, so logout and deactivation take effect at once.
- Both tokens are HttpOnly, Secure, SameSite=Lax cookies on one origin (T-06).

## 7. API communication

REST under `/api/v1`, JSON, documented with OpenAPI. Money travels as strings. Errors use one shape (API_SPECIFICATION.md). The web app translates error codes to Persian.

## 8. Errors, logging, configuration

- Global exception filter; no stack traces in responses.
- Structured logs with request id; secrets, tokens, OTPs and passwords redacted (except the development OTP fallback).
- Configuration from environment variables, validated at startup:
  `MONGODB_URI, JWT_SECRET, WEB_ORIGIN, RESEND_API_KEY, MAIL_FROM, ADMIN_EMAIL, ADMIN_PASSWORD, CRYPTO_SOURCE_URL, METALS_SOURCE_URL, FX_FALLBACK_RATE, PRICE_POLL_SECONDS, PRICE_STALE_SECONDS`.
  `PORT` is also read (default 3000). Optional values: `RESEND_API_KEY` (required in production, SEC-7), `FX_FALLBACK_RATE` (display only). `JWT_SECRET` must be at least 32 characters; `PRICE_POLL_SECONDS` is 30–60 and `PRICE_STALE_SECONDS` defaults to 3 × the poll interval.

## 9. Caching

Latest prices are held in memory and in MongoDB. No Redis in the MVP.

## 10. Deployment

Docker Compose for development: `mongo` (single-node replica set), `api`, `web`. Production: any host that runs containers or Node, plus MongoDB Atlas. The API needs a long-running process (scheduler and SSE), so it cannot run as short-lived serverless functions.
