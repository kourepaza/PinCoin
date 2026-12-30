# PinCoin

Persian, RTL digital exchange: Toman wallet; buy, sell and convert 20 assets (crypto, USDT, gold, silver); admin approval; double-entry ledger.

Next.js (`apps/web`), NestJS (`apps/api`), shared types (`packages/shared`), MongoDB replica set, npm workspaces. **No application code yet.**

## Rules

- Only `LedgerService` changes balances. Ledger entries are append-only.
- Money is `BigInt` in the smallest unit (Toman 1, crypto and USDT 8 decimals, metals 4). No floats.
- The server computes all charged or stored amounts.
- Money-moving `POST`s require an `Idempotency-Key`.
- Fees: 1% on crypto trades and conversions; 0.5% spread per side on gold, silver and USDT.
- Trades are $10 to $1,000,000. No trading on stale prices.
- Never accept real money.
- If docs conflict, or a money or security rule is missing, ask.
- Write tests with each task; 80%+ coverage on `ledger`, `trading`, `wallet`, `auth`, `market`.

## References (source of truth, read before the related work)

| Topic | Doc |
|---|---|
| Decisions and open items (OI-n) | [DECISIONS](docs/DECISIONS.md) |
| Product | [PRD](docs/PRD.md) |
| Money | [BUSINESS_RULES](docs/BUSINESS_RULES.md) |
| Design | [SYSTEM_ARCHITECTURE](docs/SYSTEM_ARCHITECTURE.md), [DATABASE_SCHEMA](docs/DATABASE_SCHEMA.md), [API_SPECIFICATION](docs/API_SPECIFICATION.md) |
| Security | [SECURITY_REQUIREMENTS](docs/SECURITY_REQUIREMENTS.md) |
| UI | [UI_UX_SPECIFICATION](docs/UI_UX_SPECIFICATION.md) |
| Tasks and order | [AGENT_EXECUTION_GUIDE](docs/AGENT_EXECUTION_GUIDE.md), [TASK_BREAKDOWN](docs/TASK_BREAKDOWN.md), [IMPLEMENTATION_PLAN](docs/IMPLEMENTATION_PLAN.md), [ROADMAP](docs/DEVELOPMENT_ROADMAP.md) |
| Testing and done | [TESTING_STRATEGY](docs/TESTING_STRATEGY.md), [ACCEPTANCE_CHECKLIST](docs/ACCEPTANCE_CHECKLIST.md) |

## Known mismatches

- `packages/shared` is behind the docs (statuses, types) and exports TypeScript source (fix in T1.2).
- T3.2 and SYSTEM_ARCHITECTURE §4 disagree on an unknown Nobitex symbol.
- Roadmap critical path is 18.0h, not 17.5h.
