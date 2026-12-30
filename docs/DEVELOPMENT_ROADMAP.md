# PinCoin — Development Roadmap

How the 58 tasks in [TASK_BREAKDOWN.md](TASK_BREAKDOWN.md) fit together. Phase numbers match [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).

## 1. Execution order

```
Phase 1  Setup                              ─┐
                                              ├─► Phase 2  Authentication ─┐
                                              └─► Phase 3  Market data ────┤
                                                                           ├─► Phase 4  Wallet & ledger
                                                                           │        │
                                                                           │        ▼
                                                                           │   Phase 5  Trading
                                                                           │        │
                                                                           │        ▼
                                                                           │   Phase 6  Admin API
                                                                           │        │
                            Phase 7 Frontend (layout from Phase 1) ◄───────┴────────┤
                                     │                                              │
                                     ▼                                              │
                            Phase 8  Charts ◄── Phase 3 candles                     │
                                     │                                              │
                                     └──────────────┬───────────────────────────────┘
                                                     ▼
                                           Phase 9  Testing (E2E, invariants, coverage)
                                                     ▼
                                           Phase 10  Fix and polish
```

Phase 2 and Phase 3 share no code and can run one after another or interleaved; they do not need to run at the same time to hit the 21-hour estimate, but doing so is safe if more than one agent is available. Phase 7's layout work (T7.1, T7.2) can start as soon as Phase 1 is done, ahead of the backend phases it otherwise depends on.

## 2. Critical path

**Phase 1 → Phase 2 → Phase 4 → Phase 5 → Phase 6 → Phase 7 → Phase 9 → Phase 10**

This path is 1.5 + 2.5 + 3.0 + 1.5 + 1.5 + 4.0 + 2.5 + 1.5 = **17.5h**. Phase 3 (2.0h) and Phase 8 (1.0h) are not on the critical path only if run alongside Phase 2 or early Phase 7; run strictly in sequence, the total is the full **21.0h** in IMPLEMENTATION_PLAN.md.

Phase 4 (wallet and ledger) is the largest single phase and the one every later phase depends on. Treat T4.1a and T4.1b (ledger core) as the single most important tasks in the project — nothing in trading, wallet, or admin reversal works correctly if it is wrong.

## 3. Integration checkpoints

Stop and verify end-to-end at these points, not just unit-by-unit:

| After | Checkpoint | How to verify |
|---|---|---|
| Phase 2 | A user can register, verify, log in, refresh, and the admin seed exists. | Manual run through `/auth/*` with curl or the API docs UI. |
| Phase 3 | Live prices for all 20 assets show in `/market/prices`, with feed state correct. | Call the endpoint; force a provider failure and see the state flip. |
| Phase 4 | A deposit can be requested and approved, and the balance is provably backed by the ledger. | TF-2–TF-5, TF-10 plus a manual ledger-sum check. |
| Phase 5 | A quote can be taken from price to executed trade, for all three operation types (buy/sell/convert). | TF-1, TF-7, TF-8 plus one of each operation type manually. |
| Phase 6 | An admin can approve, reject, adjust, and reverse, and every action is in `auditLogs`. | TF-3, TF-4, TF-9 plus a manual check of the audit collection. |
| Phase 7 + 8 | All 15 pages render, in both themes, with live data and a working chart. | Manual pass at 360/768/1280px (also T10.2). |
| Phase 9 | Every E2E scenario and TF-6 pass in CI. | CI green. |

## 4. Testing checkpoints

Do not defer all testing to Phase 9. Each phase's tasks already specify their own verification (see TASK_BREAKDOWN.md); Phase 9 exists only for:
- End-to-end scenarios that cross module boundaries (register→trade→admin-approve).
- TF-6, the randomized invariant test, which needs the whole financial engine assembled.
- Closing any coverage gap once all modules exist.

If a phase's own tests are skipped to save time, that phase is not actually done — do not mark it complete, and say so rather than letting it look finished.

## 5. Estimated total

**21.0 hours** of agent working time (D-31), approved against a 12-hour initial target. This excludes:
- Time spent waiting for the owner to answer an open item (OI-n).
- Time spent waiting for external services (API responses are fast; this is about approvals, domain purchases, etc.).

## 6. Critical path risks

| Risk | Where it bites | Mitigation |
|---|---|---|
| gold-api.com's commercial terms are unconfirmed, or Nobitex is unreachable from the real hosting server (OI-16) | Phase 3, then everything downstream | Build both providers behind the adapter interface (T-07) with a fake provider for tests, so a swap is a single-file change. Confirm access from the actual host before Phase 3 is called done. |
| T4.1a/T4.1b (ledger core) has a subtle bug | Every phase from 4 onward | Do not proceed past T4.1b until its invariant tests (BUSINESS_RULES.md §9, items 1–4) pass. This is the one task worth over-investing in. |
| Frontend (4.0h for 15 pages) is tight | Phase 7, cascading into Phase 9/10 | Build a small shared component set first (price cell, amount input, confirmation dialog, status badge — UI_UX_SPECIFICATION.md §6) so later pages are assembly, not new construction. Report an overrun as soon as it's visible, per OI-15, rather than silently cutting a MUST page. |
| Library major-version upgrades (T1.1) surface breaking changes | Phase 1, delaying everything | Read each package's own migration guide before writing code against it, not after something breaks. |
| Resend needs a verified domain for real recipients (OI-5) | Any real-user testing beyond the owner's own inbox | Development proceeds on the console-log fallback; treat the domain as an owner action item, not an agent task. |

## 7. Blockers to confirm before relying on this roadmap

From DECISIONS.md §1, still open: OI-5, OI-7 through OI-16. Of these, OI-7 (stale threshold), OI-8 (conversion fee mechanics), OI-9 (quote expiry), OI-12 (deposit/withdraw limits), OI-13 (reversal-after-spend) and OI-10 (chart details) already have the architect's recommendation folded into the relevant task in TASK_BREAKDOWN.md and should not block starting — proceed on the stated recommendation unless the owner says otherwise before that task begins. OI-5, OI-14, OI-15 and OI-16 are owner or operational matters, not implementation questions, and do not block any task above.
