# PinCoin — Agent Execution Guide

Instructions for the Claude Code session that implements PinCoin. This guide assumes [TASK_BREAKDOWN.md](TASK_BREAKDOWN.md) and [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) are both approved and current.

## 1. Before writing any code

1. Read [DECISIONS.md](DECISIONS.md) in full. It is the source of truth for every business and technical choice; every other document assumes you already know it.
2. Read [BUSINESS_RULES.md](BUSINESS_RULES.md) before touching anything that moves money. Its formulas and examples in §3 are not illustrative — they are the acceptance test.
3. For the phase you are about to start, re-read that phase's section in [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md), [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) and [API_SPECIFICATION.md](API_SPECIFICATION.md). Do not design your own shape for a collection, endpoint or module boundary when one is already specified.
4. Check [DECISIONS.md](DECISIONS.md) §1 for any open item (OI-n) tagged to the task you're about to do. Most already carry a recommendation inside the relevant TASK_BREAKDOWN.md task — follow it. If a task has no recommendation and the open item is unresolved, stop and ask the project owner rather than inventing a rule, especially for anything touching money, security, or data retention.

## 2. Order of work

Follow [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) §1–2. In short: Setup → Auth + Market data → Wallet/Ledger → Trading → Admin → Frontend → Charts → Testing → Polish. Do not start Trading (Phase 5) before the ledger (T4.1a and T4.1b) has passing invariant tests — a bug there propagates into every later phase silently.

Within a phase, do tasks in the order listed in TASK_BREAKDOWN.md; the `Depends on` field is binding, not a suggestion.

## 3. Respecting the approved architecture

- **The ledger is the only place a balance changes.** No trading, wallet, or admin code may write to the `accounts` collection directly — it goes through `LedgerService` (T4.1a, T4.1b). If you find yourself writing a balance update anywhere else, stop; that's a sign the module boundary in SYSTEM_ARCHITECTURE.md §3 is being violated.
- **The frontend never computes money that gets stored.** It may format and preview, but the number that is actually charged, credited, or recorded always comes from the backend (SEC-20).
- **Every money-moving `POST` carries an idempotency key** (T-05). Do not add a new money-moving endpoint without this.
- **Amounts are integers in the smallest unit, as `BigInt`**, never floating-point (T-02). If a calculation seems to need a float, you're working at the wrong layer — convert back to the asset's integer unit before storing or comparing.
- **Price providers sit behind the common adapter interface** (T-07, SYSTEM_ARCHITECTURE.md §4). Do not call Nobitex or gold-api.com directly from business logic; call through the adapter, so a provider swap (a real risk — see OI-16) stays a one-file change.
- Do not introduce a new library, service, or architectural pattern not named in SYSTEM_ARCHITECTURE.md without flagging it — this session's technical decisions (T-01…T-07) were made deliberately for a 21-hour budget, and swapping, say, the chart library or adding a cache layer "because it's better" is out of scope.

## 4. Code quality expectations

- TypeScript strict mode, no `any` used to silence a type error you don't understand.
- Validate every external input with a DTO (class-validator) or Zod schema; never trust a request body's shape.
- Every error a user can cause maps to one of the codes in API_SPECIFICATION.md — don't invent new ad hoc error shapes.
- Keep PRs/commits scoped to one task from TASK_BREAKDOWN.md where practical, so a reviewer (human or future agent) can tell what changed and why by the task ID alone.
- Comment the *why*, not the *what*, and only where BUSINESS_RULES.md's reasoning isn't already in the docs — don't restate the obvious.
- Persian user-facing strings throughout; don't ship an English fallback string in the UI as "good enough for now."

## 5. Testing requirements

- Write a task's tests as part of that task, not afterward — TASK_BREAKDOWN.md's "Verification" column is not optional polish.
- Every financial invariant in BUSINESS_RULES.md §9 must have a failing test before it has a passing one — i.e., write the test, watch it fail against naive code, then make it pass. This is especially true for TF-1 through TF-10 in TESTING_STRATEGY.md §5.
- Do not mock the database for ledger/trading tests — use `mongodb-memory-server` as a replica set (TESTING_STRATEGY.md §1) so multi-document transactions are exercised for real.
- Do mock external price/mail providers in every automated test — never let a test suite make a real network call to Nobitex, gold-api.com, or Resend.
- Maintain 80%+ coverage on `ledger`, `trading`, `wallet`, `auth`, `market` continuously, not as a final cleanup task — if a task's coverage drops, fix it before moving to the next task.

## 6. Completion and verification rules

A task is **not done** until:
1. It matches its own acceptance criteria in TASK_BREAKDOWN.md.
2. Its specified verification step has actually been run, not just written.
3. It has not silently broken an earlier phase's integration checkpoint (DEVELOPMENT_ROADMAP.md §3) — re-run the relevant checkpoint if there's any doubt.

A phase is **not done** until every task in it is done and its own checkpoint in DEVELOPMENT_ROADMAP.md §3 passes.

The project is **not done** until every box in [ACCEPTANCE_CHECKLIST.md](ACCEPTANCE_CHECKLIST.md) is checked, or the owner has accepted a specific exception in writing. Do not mark the MVP complete with known-failing financial or security tests, regardless of time pressure — report the shortfall and the reason instead (IMPLEMENTATION_PLAN.md's own rule: never cut ledger correctness, security, or financial tests to save time).

## 7. When something doesn't fit

If, while implementing, you find a requirement that contradicts another document, a formula that doesn't balance, or a task whose estimate is clearly wrong once you're in the code — stop and say so rather than silently reconciling it your own way. Record what you found and proposed in terms the owner can approve, the same way DECISIONS.md already records every prior resolution. Keep DECISIONS.md updated as the single place these are tracked; don't let a second, undocumented decision log start inside code comments or commit messages.

Specifically:
- A formula mismatch against BUSINESS_RULES.md §3 — fix the code to match the document, or flag the document as wrong; never silently change both to agree with each other without recording which one was right.
- An hour estimate that's clearly off once real work has started — report it immediately (OI-15's own instruction), don't quietly absorb the overrun into a later phase's budget.
- Anything that would mean accepting real money, real KYC data, or production traffic — this MVP is explicitly not ready for that (OI-14); never relax that boundary without an explicit, separate approval from the owner.
