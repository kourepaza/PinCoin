# PinCoin — Task Breakdown

58 tasks across the 10 phases in [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md). Every task cites the requirement(s) it implements. **Must** = required for ACCEPTANCE_CHECKLIST.md. **Should** = cut first if time runs out (PRD.md §9) — do not skip without telling the owner first.

Read [DECISIONS.md](DECISIONS.md) before starting any phase; it lists what is still open (OI-n) for that area.

**Model** is the recommended Claude model for that task (Haiku 5.5, Sonnet 5, Sonnet 5.5, Sonnet 5.6). **Effort** is the recommended reasoning effort (low, medium, high, xhigh) — pick the smallest effort whose failure mode this task can tolerate. Routine = Haiku 5.5 / low; standard build = Sonnet 5 / medium; anything where a subtle bug is expensive (money, longer auth/session flows) = Sonnet 5.5 / high; the ledger core, where this project's correctness is decided = Sonnet 5.6 / xhigh. Four tasks are split into smaller lettered sub-tasks (T2.4 → T2.4a/b, T4.1 → T4.1a/b, T4.6 → T4.6a/b, T7.9 → T7.9a/b); everything else keeps its original ID.

---

## Phase 1 — Setup (1.5h)

### T1.1 Upgrade dependencies (OI-6)
- Priority: Must · Depends on: — · Est: 0.3h
- Model: Haiku 5.5 · Effort: low
- Description: Move Next.js, React, Tailwind, NestJS, Mongoose and Lightweight Charts to current stable majors (see DECISIONS.md D-28, SYSTEM_ARCHITECTURE.md). Read each package's own migration notes for breaking changes.
- Deliverables: updated `package.json` files across the monorepo; a clean `npm install`.
- Acceptance criteria: `npm audit` shows no critical or high finding (SEC-28); `npm ls` shows the new majors.
- Verification: `npm audit`; both apps still start after the upgrade (checked in T1.3/T1.4).

### T1.2 Build the shared package
- Priority: Must · Depends on: T1.1 · Est: 0.2h
- Model: Sonnet 5 · Effort: medium
- Description: Make `packages/shared` build to CommonJS with type declarations so the NestJS app can import it in production (SYSTEM_ARCHITECTURE.md §1). Align its draft types/constants with BUSINESS_RULES.md: transaction types add `adjustment`/`reversal`, status adds `rejected`, fee rates match D-06/D-07, decimals match D-11.
- Deliverables: `packages/shared/dist`; a `build` script wired into the root build.
- Acceptance criteria: both apps import `@pincoin/shared` without a TypeScript path hack in production builds.
- Verification: `npm run build` from the repo root succeeds.

### T1.3 NestJS skeleton
- Priority: Must · Depends on: T1.2 · Est: 0.5h
- Model: Sonnet 5 · Effort: medium
- Description: App module, Mongoose connection (replica set, T-03), config module with startup validation for every variable in SYSTEM_ARCHITECTURE.md §8, global exception filter, `/health` endpoint, structured logger with redaction (SEC-26).
- Deliverables: `apps/api` boots; `.env.example`.
- Acceptance criteria: missing or malformed env var stops startup with a clear message; `/health` returns 200 against a running Mongo replica set.
- Verification: start with a bad env var (fails), then a good one (succeeds); call `/health`.

### T1.4 Next.js skeleton
- Priority: Must · Depends on: T1.2 · Est: 0.4h
- Model: Sonnet 5 · Effort: medium
- Description: App Router, Tailwind, shadcn/ui init, RTL root layout (`dir="rtl"`, Vazirmatn font, D-27), theme provider (system default + override, D-26), `/api` rewrite proxy to the backend (T-06).
- Deliverables: `apps/web` boots and renders an RTL placeholder page in both themes.
- Acceptance criteria: toggling the theme persists and matches system by default; a proxied request reaches the API.
- Verification: manual check in the browser at 360/768/1280 px (also covered by TESTING_STRATEGY.md §9).

### T1.5 Docker Compose and CI
- Priority: Must · Depends on: T1.3, T1.4 · Est: 0.1h
- Model: Haiku 5.5 · Effort: low
- Description: Compose file for `mongo` (replica set init), `api`, `web` (D-29). GitHub Actions workflow: install, lint, type-check, test, build (D-30, TESTING_STRATEGY.md §1).
- Deliverables: `docker-compose.yml`; `.github/workflows/ci.yml`.
- Acceptance criteria: `docker compose up` brings up a working stack; CI runs the same commands used locally.
- Verification: `docker compose up` locally; a pushed branch runs CI green.

---

## Phase 2 — Authentication (2.5h)

### T2.1 User schema and admin seed
- Priority: Must · Depends on: T1.3 · Est: 0.3h
- Model: Sonnet 5 · Effort: medium
- Description: `users` collection (DATABASE_SCHEMA.md), Argon2id hashing (SEC-1), idempotent seed script creating the first admin from env vars with no default password (D-25, SEC-16).
- Deliverables: `UsersModule`; seed script.
- Acceptance criteria: seeding twice does not duplicate the admin; a weak seeded password is rejected at startup.
- Verification: run the seed script twice; unit test on the password check.

### T2.2 OTP and mail
- Priority: Must · Depends on: T1.3 · Est: 0.5h
- Model: Sonnet 5 · Effort: medium
- Description: `otps` collection, 6-digit generation, hashed storage, 5-minute expiry, attempt cap, resend cooldown (D-19, SEC-5, SEC-6). Mail module: Resend adapter, console fallback outside production, startup failure in production with no mail key (SEC-7, OI-5).
- Deliverables: `MailModule`, `OtpService`.
- Acceptance criteria: a wrong code fails without revealing the right one; the code cannot be reused; production boot fails with no `RESEND_API_KEY`.
- Verification: unit tests for expiry, attempts and reuse (TESTING_STRATEGY.md §3).

### T2.3 Register and verify
- Priority: Must · Depends on: T2.1, T2.2 · Est: 0.3h
- Model: Sonnet 5 · Effort: medium
- Description: `POST /auth/register`, `POST /auth/verify-otp`, `POST /auth/resend-otp` (API_SPECIFICATION.md). Existing-email and existing-username handling per SEC-3 (US-1).
- Deliverables: `AuthController` register/verify endpoints.
- Acceptance criteria: a registered email never creates a second account and the response does not reveal it exists; an unverified account cannot log in (SEC-2).
- Verification: integration test covering both existing-email and existing-username paths.

### T2.4a Login and access token
- Priority: Must · Depends on: T2.3 · Est: 0.2h
- Model: Sonnet 5.5 · Effort: high
- Description: `POST /auth/login` checks email and password. Unverified accounts get `EMAIL_NOT_VERIFIED` (403, SEC-2); inactive accounts get `ACCOUNT_DISABLED` (403); any other failure returns `INVALID_CREDENTIALS` (401). Issues a 1 h JWT access token (D-21, SEC-8), set as an HttpOnly, Secure, SameSite=Lax cookie (D-22, SEC-10).
- Deliverables: login endpoint; access-token issuance; JWT guard that reads the cookie.
- Acceptance criteria: an unverified account is refused and receives no cookie; the access token expires at 1 h; cookie attributes match SEC-10.
- Verification: integration tests for wrong password, unverified, inactive, and cookie attributes.

### T2.4b Refresh tokens, rotation and reuse detection
- Priority: Must · Depends on: T2.4a · Est: 0.3h
- Model: Sonnet 5.5 · Effort: high
- Description: `sessions` collection (DATABASE_SCHEMA.md). `POST /auth/refresh`: 256-bit random refresh token stored only as a hash, 30-day life, rotated on every use (D-21, SEC-8). Presenting a previously rotated token revokes that session (SEC-9); a 10 s grace period for parallel requests applies (P). Refresh cookie limited to the auth routes (SEC-10).
- Deliverables: `sessions` collection; `RefreshService`; refresh endpoint.
- Acceptance criteria: a replayed old refresh token ends that session; the same token used twice within 10 s succeeds once without revoking; refresh cookie path covers only the auth routes.
- Verification: integration tests for rotation, replay revocation and the grace period (TESTING_STRATEGY.md §6).

### T2.5 Sessions and guards
- Priority: Must · Depends on: T2.4b · Est: 0.3h
- Model: Sonnet 5 · Effort: medium
- Description: `GET/DELETE /auth/sessions`, `POST /auth/logout`, `POST /auth/logout-all` (FR-A5, US-8). A guard on every non-public route checks session and account status live (SEC-11, SEC-13).
- Deliverables: `SessionsController`; `ActiveSessionGuard`.
- Acceptance criteria: ending a session blocks its next request immediately; a deactivated user is blocked on their very next request.
- Verification: integration test: deactivate mid-session, next call fails.

### T2.6 Password reset and change
- Priority: Must (reset) / Should (change, FR-A6) · Depends on: T2.2, T2.5 · Est: 0.3h
- Model: Sonnet 5 · Effort: medium
- Description: `POST /auth/forgot-password`, `POST /auth/reset-password` (ends all sessions), `POST /auth/change-password` (ends other sessions) (D-20, SEC-4).
- Deliverables: reset/change endpoints.
- Acceptance criteria: after reset, all old sessions are unusable; forgot-password always returns 202.
- Verification: integration test for session invalidation on reset and on change.

### T2.7 Rate limiting
- Priority: Must · Depends on: T2.3–T2.6 · Est: 0.3h
- Model: Sonnet 5.5 · Effort: high
- Description: NestJS Throttler on login, OTP send/verify/reset, trading and general API per SECURITY_REQUIREMENTS.md §5. Trusted-proxy configuration so client IPs cannot be forged.
- Deliverables: throttler guards wired per route group.
- Acceptance criteria: the 6th login attempt in 15 minutes within one IP+email is rejected with `RATE_LIMITED`.
- Verification: security test hitting the limiter (TESTING_STRATEGY.md §6).

---

## Phase 3 — Market data (2.0h)

### T3.1 Asset seed
- Priority: Must · Depends on: T1.3 · Est: 0.2h
- Model: Haiku 5.5 · Effort: low
- Description: Seed the 20 assets plus `IRT` with decimals, unit and `providerId` (PRD.md §5, D-11, D-12).
- Deliverables: idempotent seed script; `assets` collection populated.
- Acceptance criteria: re-running the seed does not duplicate or reset `enabled` flags an admin changed.
- Verification: run twice; check `enabled` survives.

### T3.2 Crypto and FX provider
- Priority: Must · Depends on: T3.1 · Est: 0.5h
- Model: Sonnet 5.5 · Effort: high
- Description: Nobitex adapter: one `GET /market/stats` call for all 17 coins plus `usdt-rls` → `R` (SYSTEM_ARCHITECTURE.md §4, D-32). Validate: positive price, known symbol, reject >20% jumps (T-07, SYSTEM_ARCHITECTURE.md §4.3).
- Deliverables: `NobitexProvider` behind the common provider interface.
- Acceptance criteria: one unknown symbol does not take down prices for the other 16; a rejected jump marks that asset's feed failed, not the whole batch.
- Verification: unit tests with a fake HTTP layer for success, timeout, 429/500, malformed body, implausible jump (TESTING_STRATEGY.md §7).

### T3.3 Metals provider
- Priority: Must · Depends on: T3.1 · Est: 0.3h
- Model: Sonnet 5 · Effort: medium
- Description: gold-api.com adapter: `GET /price/XAU`, `GET /price/XAG` (D-33).
- Deliverables: `GoldApiProvider`.
- Acceptance criteria: a failure on one metal does not affect the other or crypto.
- Verification: same fake-provider failure tests as T3.2.

### T3.4 Poller and feed state
- Priority: Must · Depends on: T3.2, T3.3 · Est: 0.4h
- Model: Sonnet 5.5 · Effort: high
- Description: Scheduled job per source (D-16), `prices` collection, feed state computed per OI-7's chosen rule (fetch age for crypto/FX, provider timestamp for metals).
- Deliverables: `MarketPollerService`.
- Acceptance criteria: a stale/failed feed is visible in `/admin/market/status` and blocks trading for the right assets only (BUSINESS_RULES.md §5) — note an FX problem blocks everything, since it shares Nobitex's request.
- Verification: integration test forcing a provider failure, then checking feed state and a blocked trade (TF-7).

### T3.5 Candles
- Priority: Must · Depends on: T3.4 · Est: 0.4h
- Model: Sonnet 5 · Effort: medium
- Description: Update 5m/1h/1d candles on each poll (SYSTEM_ARCHITECTURE.md §4). Backfill crypto history from Nobitex's history endpoint; metals start empty ("collecting data") per OI-10.
- Deliverables: `candles` collection and aggregation logic.
- Acceptance criteria: a backfilled BTC chart shows real history on first load; a metal chart shows the empty state, not an error.
- Verification: manual check after a fresh seed + one poll cycle.

### T3.6 Market API and SSE
- Priority: Must · Depends on: T3.4, T3.5 · Est: 0.2h
- Model: Sonnet 5 · Effort: medium
- Description: `GET /market/assets`, `/market/prices`, `/market/stream` (SSE), `/market/assets/:code/candles` (API_SPECIFICATION.md §Market).
- Deliverables: `MarketController`.
- Acceptance criteria: SSE pushes on connect and on every price update, plus a heartbeat; the proxy does not buffer it.
- Verification: reconnect test and polling-fallback test (TESTING_STRATEGY.md §7).

---

## Phase 4 — Wallet and ledger (3.0h)

### T4.1a Accounts and guarded balance changes
- Priority: Must · Depends on: T1.3 · Est: 0.3h
- Model: Sonnet 5.6 · Effort: xhigh
- Description: `accounts` collection (DATABASE_SCHEMA.md) with its unique index. `LedgerService` is the **only** code that changes a balance (SYSTEM_ARCHITECTURE.md §3). Every decrease on a user account is a conditional update `balance >= amount`; a failed condition aborts rather than clamping (NFR-2, invariant 3). Amounts are `BigInt` (T-02).
- Deliverables: `LedgerModule` with debit and credit primitives on accounts.
- Acceptance criteria: a decrease larger than the balance is refused and the stored balance is unchanged; zero or negative amounts are refused; only system accounts may go negative (BUSINESS_RULES.md §6).
- Verification: unit tests at exact balance, one unit over, zero and negative amounts.

### T4.1b Append-only ledger entries and balance assertions
- Priority: Must · Depends on: T4.1a · Est: 0.4h
- Model: Sonnet 5.6 · Effort: xhigh
- Description: `ledgerEntries` collection, append-only with no update or delete path (SEC-24, invariant 4). Before commit, each transaction's entries must balance per asset (BUSINESS_RULES.md §8, invariant 1). Invariant 2 (balance equals sum of entries) is tested here and monitored later by T4.7.
- Deliverables: `LedgerService.post(entries)`; invariant unit tests.
- Acceptance criteria: an unbalanced set of entries is rejected before any write; no code path can update or delete an entry; after 50 random valid posts, each balance equals the sum of its entries.
- Verification: unit tests for unbalanced rejection and the 50-post balance check (TESTING_STRATEGY.md §3).

### T4.2 System accounts
- Priority: Must · Depends on: T4.1b · Est: 0.1h
- Model: Haiku 5.5 · Effort: low
- Description: Seed `FEE`, `HOUSE`, `EXTERNAL` accounts, which may go negative (BUSINESS_RULES.md §6).
- Deliverables: seed addition.
- Acceptance criteria: user accounts cannot go negative; system accounts can.
- Verification: unit test attempting a negative user balance vs. a negative `HOUSE` balance.

### T4.3 Deposits
- Priority: Must · Depends on: T4.1b, T4.2 · Est: 0.4h
- Model: Sonnet 5.5 · Effort: high
- Description: `POST /wallet/deposits` creates a `pending` transaction with no balance change; admin approval moves `EXTERNAL → user` (BUSINESS_RULES.md §7, FR-W2, US-2).
- Deliverables: deposit request + approval flow.
- Acceptance criteria: the balance is unchanged until approval, then increases by exactly the requested amount.
- Verification: integration test for the full pending→approved path.

### T4.4 Withdrawals
- Priority: Must · Depends on: T4.1b, T4.2 · Est: 0.5h
- Model: Sonnet 5.5 · Effort: high
- Description: `POST /wallet/withdrawals` holds the amount; approve moves it to `EXTERNAL`; reject or cancel returns it (FR-W3, FR-W4, US-6). Apply the $10/$1M limits to deposits and withdrawals (OI-12).
- Deliverables: withdrawal request/approve/reject/cancel.
- Acceptance criteria: a held amount cannot be spent elsewhere; cancel only works while still pending and only for the owner.
- Verification: integration test for hold, reject, cancel, and the owner-only rule.

### T4.5 Transaction history
- Priority: Must · Depends on: T4.3, T4.4 · Est: 0.3h
- Model: Sonnet 5 · Effort: medium
- Description: `GET /transactions`, `GET /transactions/:id` (own only), `GET /wallet` (API_SPECIFICATION.md §Wallet, FR-W1, FR-W5).
- Deliverables: `WalletController` read endpoints.
- Acceptance criteria: a user cannot read another user's transaction by id (SEC-14).
- Verification: authorization test (TESTING_STRATEGY.md §6).

### T4.6a Idempotency-Key handling
- Priority: Must · Depends on: T4.3, T4.4 · Est: 0.3h
- Model: Sonnet 5.5 · Effort: high
- Description: `Idempotency-Key` header required on every money-moving `POST` (T-05, API_SPECIFICATION.md Conventions). Stored with a unique index on `{userId, idempotencyKey}`. A repeated key returns the stored result; the same key with a different body returns `IDEMPOTENCY_CONFLICT` (409).
- Deliverables: idempotency interceptor; unique index.
- Acceptance criteria: a repeated request returns the original response with no second write; reuse with a different body is refused.
- Verification: TF-2 (TESTING_STRATEGY.md §5).

### T4.6b Concurrency guarantees
- Priority: Must · Depends on: T4.6a · Est: 0.4h
- Model: Sonnet 5.6 · Effort: xhigh
- Description: Approve, reject, cancel and reverse change status only through a conditional update on the current status (SYSTEM_ARCHITECTURE.md §5). Implements and tests TF-3 (two approvals of one deposit credit once), TF-4 (cancel and approve at once: one wins), TF-5 (forced error between balance update and ledger insert: nothing changes) and TF-10 (insufficient balance: no partial change).
- Deliverables: conditional status updates; concurrency suite running against a replica-set memory server.
- Acceptance criteria: all four tests pass on 20 consecutive runs with no flakes.
- Verification: run in CI with the replica set (TESTING_STRATEGY.md §1).

### T4.7 Balance integrity check
- Priority: Should · Depends on: T4.1b · Est: 0.3h
- Model: Sonnet 5 · Effort: medium
- Description: Scheduled job comparing stored balances to ledger sums, logging a mismatch (SYSTEM_ARCHITECTURE.md §5, invariant 2).
- Deliverables: `IntegrityCheckService`.
- Acceptance criteria: an injected mismatch in a test is logged as an error.
- Verification: unit test with a deliberately corrupted balance.

---

## Phase 5 — Trading (1.5h)

### T5.1 Fee and conversion formulas
- Priority: Must · Depends on: T1.2 · Est: 0.5h
- Model: Sonnet 5.5 · Effort: high
- Description: Implement BUSINESS_RULES.md §3 exactly: crypto buy/sell, metal/USDT spread, conversion with residual (OI-8 resolved: mid price both sides, 1% fee only, booked in Toman).
- Deliverables: `PricingService` (pure functions, no I/O).
- Acceptance criteria: every worked example in BUSINESS_RULES.md §3 produces the stated figures exactly.
- Verification: unit tests asserting each example (TESTING_STRATEGY.md §3).

### T5.2 Quotes
- Priority: Must · Depends on: T3.6, T5.1 · Est: 0.3h
- Model: Sonnet 5.5 · Effort: high
- Description: `POST /trading/quotes`: locks a price for a short window (OI-9: 15s), stores it with the transaction's planned amounts.
- Deliverables: `quotes` collection, `QuoteService`.
- Acceptance criteria: an expired or already-used quote is refused with the right error code.
- Verification: TF-8.

### T5.3 Execute trades
- Priority: Must · Depends on: T4.1b, T4.6b, T5.2 · Est: 0.5h
- Model: Sonnet 5.5 · Effort: high
- Description: `POST /trading/execute` runs the atomic flow in SYSTEM_ARCHITECTURE.md §5: validate quote and feed freshness, post ledger entries, enforce $10/$1M limits.
- Deliverables: `TradingService.execute`.
- Acceptance criteria: a trade on a stale/disabled asset is refused with nothing changed; a trade within limits on a fresh feed succeeds atomically.
- Verification: TF-1, TF-7.

### T5.4 Trading tests
- Priority: Must · Depends on: T5.3 · Est: 0.2h
- Model: Sonnet 5 · Effort: medium
- Description: Close remaining gaps in TF-1, TF-7, TF-8 beyond what's covered inline in T5.2/T5.3.
- Deliverables: test suite additions.
- Acceptance criteria: all three pass under parallel load.
- Verification: CI run.

---

## Phase 6 — Admin API (1.5h)

### T6.1 Admin stats
- Priority: Must (core counts) / Should (asset volume breakdown) · Depends on: T4.5 · Est: 0.2h
- Model: Sonnet 5 · Effort: medium
- Description: `GET /admin/stats` (FR-D1, API_SPECIFICATION.md §Admin).
- Deliverables: `AdminController` stats endpoint.
- Acceptance criteria: counts match the database at the time of the call.
- Verification: integration test against seeded data.

### T6.2 User management
- Priority: Must · Depends on: T2.5 · Est: 0.3h
- Model: Sonnet 5 · Effort: medium
- Description: `GET /admin/users`, `GET /admin/users/:id`, `PATCH /admin/users/:id/status`, `POST /admin/users/:id/logout` (FR-D2). An admin cannot deactivate their own account (API_SPECIFICATION.md §Admin).
- Deliverables: user admin endpoints.
- Acceptance criteria: deactivating self is refused; deactivating another user ends their sessions.
- Verification: integration test for both cases.

### T6.3 Balance adjustment
- Priority: Must · Depends on: T4.1b · Est: 0.2h
- Model: Sonnet 5.5 · Effort: high
- Description: `POST /admin/users/:id/adjustments`, reason mandatory, posts `HOUSE ↔ user` entries (FR-D3, BUSINESS_RULES.md §7).
- Deliverables: adjustment endpoint.
- Acceptance criteria: a missing reason is rejected at validation; the ledger balances afterward.
- Verification: unit test on the ledger entries produced.

### T6.4 Transaction review
- Priority: Must · Depends on: T4.3, T4.4 · Est: 0.3h
- Model: Sonnet 5.5 · Effort: high
- Description: `POST /admin/transactions/:id/approve`, `/reject` (FR-D5, part 1).
- Deliverables: review endpoints.
- Acceptance criteria: a non-pending transaction cannot be approved or rejected twice (conditional update on status).
- Verification: TF-3, TF-4.

### T6.5 Reversal
- Priority: Must · Depends on: T6.4 · Est: 0.3h
- Model: Sonnet 5.5 · Effort: high
- Description: `POST /admin/transactions/:id/reverse` posts opposite entries at original amounts; refused if it would make any balance negative (OI-13, FR-D5 part 2).
- Deliverables: reversal endpoint.
- Acceptance criteria: reversing a transaction whose funds were already spent elsewhere is refused with nothing changed.
- Verification: TF-9.

### T6.6 Assets and audit
- Priority: Must · Depends on: T3.1 · Est: 0.2h
- Model: Sonnet 5 · Effort: medium
- Description: `GET/PATCH /admin/assets`, `GET /admin/market/status` (FR-D6). Every admin action in this phase writes an `auditLogs` entry with actor, action and reason (SEC-23).
- Deliverables: asset toggle endpoint; audit writes wired into T6.2–T6.5.
- Acceptance criteria: disabling an asset blocks new trades on it immediately; every admin action from this phase has a matching audit entry.
- Verification: check `auditLogs` after exercising each admin action.

---

## Phase 7 — Frontend (4.0h)

### T7.1 Theme and layout shell
- Priority: Must · Depends on: T1.4 · Est: 0.4h
- Model: Sonnet 5 · Effort: medium
- Description: Design tokens from UI_UX_SPECIFICATION.md §4 (OI-11 resolved by that document), glass surfaces on cards/bars/dialogs only, solid fallback where blur is unsupported.
- Deliverables: Tailwind theme config, base components.
- Acceptance criteria: dark/light/system all render correctly; no blur-unsupported browser shows a transparent, unreadable card.
- Verification: visual check in both themes.

### T7.2 Navigation
- Priority: Must (desktop/admin) / Should (mobile polish) · Depends on: T7.1 · Est: 0.4h
- Model: Sonnet 5 · Effort: medium
- Description: Top bar, signed-in sidebar, admin sidebar, route groups `(public)`/`(app)`/`(admin)` with server-side access checks, not just client guards (UI_UX_SPECIFICATION.md §2, SYSTEM_ARCHITECTURE.md §2).
- Deliverables: layout components per route group.
- Acceptance criteria: a direct URL visit to an admin page as a normal user is blocked server-side, not just hidden in the menu.
- Verification: manual check; covered further by TESTING_STRATEGY.md §6 authorization tests.

### T7.3 Auth pages
- Priority: Must · Depends on: T2.3–T2.6, T7.1 · Est: 0.5h
- Model: Sonnet 5 · Effort: medium
- Description: Register, verify-code, login, forgot/reset password pages (UI_UX_SPECIFICATION.md §1, pages 2–5); password-rule checklist; resend countdown.
- Deliverables: four pages with React Hook Form + Zod validation.
- Acceptance criteria: every FR-A1–A4 and SEC-3 behaviour is reachable and shows the right Persian error messages.
- Verification: E2E scenario 1 (TESTING_STRATEGY.md §8).

### T7.4 Market pages
- Priority: Must (list/layout) / Should (landing polish) · Depends on: T3.6, T7.1 · Est: 0.5h
- Model: Sonnet 5 · Effort: medium
- Description: Landing page, market list (table/cards, search, filter), asset detail layout without the chart yet (UI_UX_SPECIFICATION.md pages 1, 6, 7).
- Deliverables: three pages, live via SSE/polling.
- Acceptance criteria: stale/failed feed shows the amber banner and disables trade buttons with a reason (FR-M4).
- Verification: force a feed failure and check the banner (TF-7's UI side).

### T7.5 Dashboard
- Priority: Must · Depends on: T4.5, T7.1 · Est: 0.3h
- Model: Sonnet 5 · Effort: medium
- Description: Portfolio summary, holdings, quick actions, recent activity (UI_UX_SPECIFICATION.md page 8).
- Deliverables: dashboard page.
- Acceptance criteria: totals match the wallet endpoint.
- Verification: manual check against `/wallet`.

### T7.6 Wallet page
- Priority: Must · Depends on: T4.3–T4.5, T7.1 · Est: 0.5h
- Model: Sonnet 5.5 · Effort: high
- Description: Balances, deposit/withdraw dialogs (mock gateway screen), cancel action, history (UI_UX_SPECIFICATION.md page 9, FR-W1–W5).
- Deliverables: wallet page and dialogs.
- Acceptance criteria: a pending request shows as pending and cannot be spent; cancel works only while pending.
- Verification: E2E scenario 2 and 3 (TESTING_STRATEGY.md §8).

### T7.7 Trade page
- Priority: Must · Depends on: T5.2, T5.3, T7.1 · Est: 0.5h
- Model: Sonnet 5.5 · Effort: high
- Description: Buy/sell/convert tabs, amount input with limits hint, quote preview with countdown, confirmation dialog, receipt (UI_UX_SPECIFICATION.md page 10, FR-T1–T4).
- Deliverables: trade page.
- Acceptance criteria: the preview matches what actually executes on confirm; an expired quote is handled gracefully, not as a generic error.
- Verification: E2E scenario 2.

### T7.8 Profile page
- Priority: Must (sessions) / Should (change password, FR-A6) · Depends on: T2.5, T2.6, T7.1 · Est: 0.3h
- Model: Sonnet 5 · Effort: medium
- Description: Account info, change password, session list with end/end-all, theme control (UI_UX_SPECIFICATION.md page 11, FR-A5, FR-A6, US-8).
- Deliverables: profile page.
- Acceptance criteria: ending another session there makes that session's next request fail immediately.
- Verification: manual check reusing T2.5's integration test scenario from the UI.

### T7.9a Admin overview and users pages
- Priority: Must · Depends on: T6.1, T6.2, T7.1 · Est: 0.3h
- Model: Sonnet 5 · Effort: medium
- Description: Overview (statistic cards, recent activity, feed status) and users (search, detail drawer, activate or deactivate, force logout) (UI_UX_SPECIFICATION.md pages 12–13; FR-D1, FR-D2).
- Deliverables: two admin pages.
- Acceptance criteria: statistics match `/admin/stats`; a deactivated user shows as inactive after refresh.
- Verification: manual check against the API responses.

### T7.9b Transactions and assets pages
- Priority: Must · Depends on: T6.4, T6.5, T6.6, T7.9a · Est: 0.3h
- Model: Sonnet 5.5 · Effort: high
- Description: Transactions page with filters and approve, reject and reverse actions; reject, reverse and adjustments require a reason (UI_UX_SPECIFICATION.md pages 14–15; FR-D4–FR-D6). Assets page with the enable toggle and feed state.
- Deliverables: two admin pages with confirmation dialogs.
- Acceptance criteria: reject and reverse cannot be submitted without a reason; a refused reversal (`REVERSAL_NOT_POSSIBLE`) shows a Persian message and changes nothing.
- Verification: E2E scenario 2, admin leg (TESTING_STRATEGY.md §8).

---

## Phase 8 — Charts (1.0h)

### T8.1 Candlestick chart
- Priority: Must (chart) / Should (MA indicators) · Depends on: T3.5, T7.4 · Est: 0.6h
- Model: Sonnet 5.5 · Effort: medium
- Description: TradingView Lightweight Charts on the asset detail page; range tabs 1D/1W/1M/1Y; Toman/USD toggle; MA(7) and MA(25) overlays (D-18, OI-10, FR-M3).
- Deliverables: chart component.
- Acceptance criteria: switching ranges and currency redraws correctly; a metal asset shows "collecting data" instead of a broken chart.
- Verification: manual check against T3.5's seeded candles.

### T8.2 Live chart updates
- Priority: Must · Depends on: T8.1, T3.6 · Est: 0.4h
- Model: Sonnet 5 · Effort: medium
- Description: Wire the open candle to SSE price updates so the current candle moves live.
- Deliverables: live-updating chart.
- Acceptance criteria: a new price tick visibly updates the current candle without a page reload.
- Verification: manual check with the poller running.

---

## Phase 9 — Testing (2.5h)

*(Unit and integration tests for each module are included in that module's phase above. This phase covers end-to-end, the random invariant test, and closing coverage gaps.)*

### T9.1 E2E scenarios 1–3
- Priority: Must · Depends on: T7.3, T7.6, T7.7 · Est: 0.8h
- Model: Sonnet 5 · Effort: medium
- Description: Playwright setup; register→login; deposit→approve→buy→sell→convert→history; withdraw→reject→balance restored (TESTING_STRATEGY.md §8, scenarios 1–3).
- Deliverables: Playwright config and specs.
- Acceptance criteria: all three pass headless in CI.
- Verification: CI run.

### T9.2 E2E scenarios 4–6
- Priority: Must · Depends on: T7.4, T7.9b, T7.1 · Est: 0.6h
- Model: Sonnet 5 · Effort: medium
- Description: Stale-feed banner; admin deactivates user mid-session; theme switch and RTL layout (TESTING_STRATEGY.md §8, scenarios 4–6).
- Deliverables: three more Playwright specs.
- Acceptance criteria: all pass; scenario 5 confirms the user is signed out, not just flagged.
- Verification: CI run.

### T9.3 Random invariant test
- Priority: Must · Depends on: T4.6b, T5.3, T6.5 · Est: 0.5h
- Model: Sonnet 5.5 · Effort: high
- Description: TF-6 — a randomized sequence of ~500 operations (deposits, trades, reversals, adjustments) checked against every invariant in BUSINESS_RULES.md §9.
- Deliverables: a property-style test harness.
- Acceptance criteria: zero invariant violations across the run.
- Verification: CI run; re-run on failure with the same seed to reproduce.

### T9.4 Coverage and CI gaps
- Priority: Must · Depends on: all prior test tasks · Est: 0.6h
- Model: Sonnet 5 · Effort: medium
- Description: Fill any remaining gap to 80%+ on `ledger`, `trading`, `wallet`, `auth`, `market` (D-30, NFR-6); finalize the CI workflow (coverage report, build step).
- Deliverables: coverage report; green CI.
- Acceptance criteria: coverage threshold enforced in CI, failing the build if it regresses.
- Verification: CI run showing the coverage gate.

---

## Phase 10 — Fix and polish (1.5h)

### T10.1 Integration bug-fixing
- Priority: Must · Depends on: all feature phases · Est: 0.5h
- Model: Sonnet 5.5 · Effort: high
- Description: Fix issues found while wiring frontend to backend end-to-end.
- Deliverables: bug fixes with regression tests where the bug was financial or security-related.
- Acceptance criteria: all E2E scenarios in T9.1/T9.2 still pass after fixes.
- Verification: full CI run.

### T10.2 Responsive and accessibility
- Priority: Must (responsive) / Should (full WCAG AA, NFR-5) · Depends on: T7.1–T7.9b · Est: 0.4h
- Model: Sonnet 5 · Effort: medium
- Description: Verify all 15 pages at 360/768/1280px in both themes (TESTING_STRATEGY.md §9); keyboard operation of trade and confirm dialogs; contrast; focus visibility.
- Deliverables: layout/accessibility fixes.
- Acceptance criteria: no horizontal scroll or broken layout at the three widths; trade flow completable by keyboard alone.
- Verification: manual check at each width; keyboard-only run-through.

### T10.3 Security and dependency fixes
- Priority: Must · Depends on: T1.1 · Est: 0.3h
- Model: Sonnet 5.5 · Effort: high
- Description: Re-run `npm audit` (SEC-28); walk the SEC-1…SEC-28 checklist against the actual implementation.
- Deliverables: dependency bumps/patches; any fixed security gaps.
- Acceptance criteria: no critical/high `npm audit` finding; every SEC item verified or explicitly flagged to the owner.
- Verification: `npm audit`; manual checklist walkthrough.

### T10.4 Documentation and final walkthrough
- Priority: Must · Depends on: all other tasks · Est: 0.3h
- Model: Haiku 5.5 · Effort: low
- Description: README (setup, env vars, how to run), then walk every box in ACCEPTANCE_CHECKLIST.md.
- Deliverables: README; completed (or explicitly exception-noted) ACCEPTANCE_CHECKLIST.md.
- Acceptance criteria: a new developer can follow the README from clone to running stack.
- Verification: follow the README on a clean checkout.

---

## Summary

| Phase | Tasks | Hours |
|---|---|---|
| 1 Setup | T1.1–T1.5 | 1.5 |
| 2 Authentication | T2.1–T2.7 | 2.5 |
| 3 Market data | T3.1–T3.6 | 2.0 |
| 4 Wallet and ledger | T4.1a–T4.7 | 3.0 |
| 5 Trading | T5.1–T5.4 | 1.5 |
| 6 Admin API | T6.1–T6.6 | 1.5 |
| 7 Frontend | T7.1–T7.9b | 4.0 |
| 8 Charts | T8.1–T8.2 | 1.0 |
| 9 Testing | T9.1–T9.4 | 2.5 |
| 10 Fix and polish | T10.1–T10.4 | 1.5 |
| **Total** | **58 tasks** | **21.0** |


## Model usage

How the work splits across models, so the owner can see the cost mix before approving.

| Model | Tasks | Hours |
|---|---|---|
| Haiku 5.5 | 5 | 1.0 |
| Sonnet 5 | 29 | 10.7 |
| Sonnet 5.5 | 21 | 8.2 |
| Sonnet 5.6 | 3 | 1.1 |
| **Total** | **58** | **21.0** |
