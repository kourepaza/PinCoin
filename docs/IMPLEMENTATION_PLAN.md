# PinCoin — Implementation Plan

Phase-level plan. Detailed tasks are produced in Phase C after these documents are approved. Total approved estimate: **21 hours** of agent working time.

## Before starting
Answer OI-6 in [DECISIONS.md](DECISIONS.md). OI-7 to OI-13 are needed before their modules. Waiting for answers, API keys or a domain is not counted in the 21 hours.

## Current state
A monorepo skeleton exists: package and TypeScript configs, a draft of shared types, installed dependencies. There is no application code, no commit, and no build has been run.

## Phases

| # | Phase | Hours | Depends on | Tasks | Verified when |
|---|---|---|---|---|---|
| 1 | Setup | 1.5 | OI-6 | upgrade versions; NestJS and Next.js skeletons; build shared package; Compose with Mongo replica set; env validation; lint, test, CI | both apps start; CI commands pass locally |
| 2 | Authentication | 2.5 | 1 | users, OTP, mail, login, rotation, sessions, reset, rate limits, admin seed | auth integration and security tests pass |
| 3 | Market data | 2.0 | 1, OI-7 | asset seed, provider adapters, poller, feed state, candles, SSE | fake-provider failure tests pass; live fetch works |
| 4 | Wallet and ledger | 3.0 | 2, 3, OI-12 | accounts, entries, deposits, withdrawals, cancel, history, idempotency | TF-2 to TF-5, TF-10 pass |
| 5 | Trading | 1.5 | 3, 4, OI-8/9 | fee rules, quotes, buy, sell, convert, limits | formula examples, TF-1, TF-7, TF-8 pass |
| 6 | Admin API | 1.5 | 4, 5, OI-13 | stats, users, adjustments, approve, reject, reverse, assets, audit | TF-9 and authorization tests pass |
| 7 | Frontend | 4.0 | 2–6 (layout can start after 1), OI-11 | theme, RTL, layout, 15 pages, states | journeys work in browser at three widths |
| 8 | Charts | 1.0 | 3, 7, OI-10 | candlestick, ranges, indicators, live update | chart matches stored candles |
| 9 | Testing | 2.5 | alongside 2–8 | E2E scenarios, random invariant test, coverage gaps, CI | 80% on critical modules; E2E green |
| 10 | Fix and polish | 1.5 | all | integration bugs, responsive, accessibility, audit fixes, README | ACCEPTANCE_CHECKLIST.md complete |
| | **Total** | **21.0** | | | |

Testing hours in row 9 are for E2E and gaps; unit and integration tests are part of each phase.

## Order and parallel work
Critical path: 1 → 2 (with 3) → 4 → 5 → 6 → 7 → 10. After phase 1, market data (3) can run beside authentication (2), and frontend theme work can run beside backend work.

## Risks
| Risk | Effect | Response |
|---|---|---|
| gold-api.com terms unconfirmed, or Nobitex unreachable from the server (OI-16) | trading cannot work live | adapters and a fake provider; confirm terms before launch |
| Frontend of 15 pages in 4 h | overrun | shared components; report early (OI-15) |
| Version upgrades bring breaking changes | setup overrun | read the installed version's documentation first |
| Email domain missing | real users cannot register | console fallback for development |

If time runs short, propose cuts from the SHOULD list in PRD.md §9 to the owner. Never cut ledger correctness, security or financial tests.
