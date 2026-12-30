# PinCoin — Acceptance Checklist

## Functional
- [ ] Register, verify by code, log in, log out (FR-A1–A3)
- [ ] Reset and change password; view and end sessions (FR-A4–A6)
- [ ] 20 assets with Toman and USD prices, metals per troy ounce (FR-M1)
- [ ] Prices update without reload at the approved interval (FR-M2)
- [ ] Candlestick charts with all ranges and indicators (FR-M3)
- [ ] Stale or failed feed shows age and disables trading (FR-M4)
- [ ] Deposit and withdrawal with approval, rejection and cancel (FR-W1–W4)
- [ ] History with filters and details (FR-W5)
- [ ] Buy, sell, convert with preview (FR-T1–T4)
- [ ] Admin overview, users, adjustments, review, reversal, assets, feed status (FR-D1–D6)

## Financial
- [ ] Every formula example in BUSINESS_RULES.md §3 gives the stated result
- [ ] Fees reach the platform wallet and cannot be edited
- [ ] All invariants in BUSINESS_RULES.md §9 hold after the test suite
- [ ] TF-1 to TF-10 pass
- [ ] $10 minimum and $1,000,000 maximum enforced

## Security
- [ ] SEC-1 to SEC-28 verified
- [ ] No secret in the repository or logs
- [ ] No critical or high `npm audit` finding

## Technical
- [ ] Clean install, lint, type check and build pass
- [ ] `docker compose up` starts a working system with seed data
- [ ] Production start of the API works with the built shared package
- [ ] README explains setup and environment variables

## Testing
- [ ] Unit, integration and E2E tests pass
- [ ] 80%+ coverage on critical modules
- [ ] CI passes on GitHub

## Interface
- [ ] Persian and RTL on all 15 pages
- [ ] Dark, light and system theme
- [ ] No layout break at 360, 768, 1280 px
- [ ] Loading, empty, error and success states present

## MVP is complete when
All boxes are ticked or the owner has accepted each exception in writing, every blocker in DECISIONS.md §1 is closed, and no real money is being accepted.
