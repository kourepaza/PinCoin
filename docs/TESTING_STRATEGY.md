# PinCoin — Testing Strategy

Tests are written with each feature, not at the end.

## 1. Tools

| Layer | Tool |
|---|---|
| API unit and integration | Vitest with unplugin-swc (Nest decorators and DI), Supertest |
| Database in tests | `mongodb-memory-server` as a replica set |
| Shared and web unit | Vitest, Testing Library |
| End to end | Playwright (desktop and mobile viewports) |
| CI | GitHub Actions: lint, type check, tests, coverage, build (needs a GitHub repository) |

External services are replaced by fakes: price providers and mail are never called in tests. Time is controllable.

## 2. Coverage
At least **80%** of lines and branches in `ledger`, `trading`, `wallet`, `auth` and `market`. Other code has no fixed target.

## 3. Unit tests
Fee, spread, conversion and residual formulas (all examples in BUSINESS_RULES.md §3) · rounding at boundaries · limits at $9.99, $10, $1,000,000, $1,000,000.01 · precision rejection · rial to Toman · feed state by age · password rules · OTP expiry and attempts · token rotation.

## 4. Integration tests
Register → verify → login → refresh → logout · reset password · deposit approve and reject · withdrawal hold, approve, reject, cancel · quote and execute buy, sell, convert · reversal · adjustment · authorization of every route.

## 5. Critical financial tests

| ID | Test | Expected |
|---|---|---|
| TF-1 | 20 parallel sells of the same balance | only what the balance covers succeeds; never negative |
| TF-2 | Same idempotency key sent 10 times in parallel | one transaction |
| TF-3 | Two approvals of one deposit at once | credited once |
| TF-4 | Cancel and approve at once | exactly one wins |
| TF-5 | Forced error between balance update and ledger insert | nothing changes |
| TF-6 | Random sequence of 500 operations | all invariants in BUSINESS_RULES.md §9 hold |
| TF-7 | Trade with stale or failed crypto, metals or FX feed | 503 for affected assets; others work (FX blocks all) |
| TF-8 | Expired, reused or another user's quote | refused |
| TF-9 | Reversal after funds were spent | refused, nothing changes |
| TF-10 | Insufficient balance | refused, no partial change |

## 6. Security tests
Login lockout · OTP brute force · refresh reuse revokes the session · deactivated user blocked at once · user cannot read another's transaction or call admin routes · wrong `Origin` rejected · extra or operator-style fields rejected · secrets absent from logs.

## 7. Market failure tests
Provider timeout, HTTP 429 and 500, empty or malformed body, zero or negative price, implausible jump, recovery after failure, SSE reconnect and polling fallback.

## 8. End-to-end scenarios
1. Register with code → login.
2. Deposit → admin approves → buy → sell → convert → history.
3. Withdraw → admin rejects → balance restored.
4. Feed goes stale → banner shown, buttons disabled.
5. Admin deactivates user → user is signed out.
6. Theme switch and RTL layout.

## 9. UI checks
Screens at 360, 768 and 1280 px in both themes; no horizontal scroll; loading, empty and error states; keyboard use of trade and confirm dialogs.
