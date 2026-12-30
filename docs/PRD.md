# PinCoin — Product Requirements

Status: draft for owner review. Open items (OI-n) are in [DECISIONS.md](DECISIONS.md).

## 1. Overview

PinCoin is a Persian, right-to-left digital exchange. Users hold a Toman wallet, buy and sell about 20 assets (crypto, gold, silver, USDT), and convert one asset directly into another. Prices are shown in Toman, with USD as secondary information.

## 2. Business goals

- Offer a trustworthy, premium-looking exchange for Iranian retail users and traders.
- Earn revenue from fees (1%) and metal/USDT spread (0.5% per side).
- Keep money records provably consistent, so a real payment gateway can be added later.

**MVP limit:** deposits and withdrawals are simulated. The MVP must not accept real money (OI-14).

## 3. Non-goals

See "Out of scope" in DECISIONS.md §5.

## 4. Roles

| Role | Can |
|---|---|
| Visitor | See the landing page, market list and asset charts; register; log in. |
| User | Everything a visitor can, plus wallet, trading, history, profile and sessions. |
| Admin | See statistics; manage users and assets; approve, reject and reverse transactions; adjust balances; see feed status. |

## 5. Assets (PROPOSED list, owner to review)

Crypto: BTC, ETH, BNB, XRP, SOL, ADA, DOGE, TRX, ATOM, DOT, POL, LTC, BCH, LINK, AVAX, XLM, UNI.
Stablecoin: USDT. Metals (per troy ounce): XAU (gold), XAG (silver). **Total: 20.**

## 6. Functional requirements

### Accounts
| ID | Requirement |
|---|---|
| FR-A1 | Register with username, email, password (rules: D-20). |
| FR-A2 | Verify email with a 6-digit OTP before the account can log in; resend is rate-limited. |
| FR-A3 | Log in with email and password; stay signed in through rotating refresh tokens. |
| FR-A4 | Reset a forgotten password by email OTP; this ends all sessions. |
| FR-A5 | View active sessions; end one or all. |
| FR-A6 | Change password while signed in. |

### Market
| ID | Requirement |
|---|---|
| FR-M1 | List all enabled assets with Toman price, USD price, 24 h change and update age. |
| FR-M2 | Refresh prices every 30–60 s without reloading the page. |
| FR-M3 | Show a candlestick chart per asset with several time ranges and indicators (OI-10). |
| FR-M4 | When a feed is stale or failed, show the last price with its age and disable trading for affected assets. |

### Wallet and trading
| ID | Requirement |
|---|---|
| FR-W1 | Show Toman and asset balances, and total value in Toman and USD. |
| FR-W2 | Request a simulated deposit through a mock gateway screen; balance changes only on admin approval. |
| FR-W3 | Request a simulated withdrawal; the amount is held until approved, rejected or cancelled. |
| FR-W4 | Cancel own pending request. |
| FR-W5 | See transaction history with filters and details (price, fee, status). |
| FR-T1 | Buy an asset with Toman. |
| FR-T2 | Sell an asset for Toman. |
| FR-T3 | Convert asset to asset in one step. |
| FR-T4 | Preview amount, price, fee or spread and result before confirming. |

### Admin
| ID | Requirement |
|---|---|
| FR-D1 | Overview: total users, Toman and asset volume, pending requests, recent transactions. |
| FR-D2 | Search and view users; activate or deactivate; force logout. |
| FR-D3 | Adjust a user's balance with a mandatory reason. |
| FR-D4 | Filter all transactions by type, status, user and date. |
| FR-D5 | Approve or reject deposits and withdrawals; reverse completed transactions with a reason. |
| FR-D6 | Enable or disable trading per asset; see price feed status. |

## 7. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-1 | Persian UI, full RTL, responsive from 360 px to desktop, dark and light themes. |
| NFR-2 | Money operations are atomic and idempotent; balances are never negative. |
| NFR-3 | Security as in SECURITY_REQUIREMENTS.md. |
| NFR-4 | PROPOSED targets: API reads under 500 ms and trades under 1 s at p95 on light load. |
| NFR-5 | WCAG 2.1 AA contrast and keyboard access (PROPOSED). |
| NFR-6 | 80%+ test coverage on critical paths. |

## 8. User stories and acceptance criteria

**US-1 Register.** As a visitor I create an account.
- A weak password or taken username is refused with a Persian message.
- A registered email never creates a second account, and its existence is not revealed (SEC-3).
- A wrong or expired code is refused; a correct code activates the account once.

**US-2 Deposit.** As a user I add Toman.
- The request appears as pending and does not change the balance.
- After admin approval the balance increases by exactly the requested amount.

**US-3 Buy.** As a user I buy an asset.
- The preview shows price, fee and total Toman.
- On confirm, both balances change together and the fee reaches the platform wallet.
- Too little balance, amount outside limits, stale price or disabled asset: refused, nothing changes.

**US-4 Sell.** Same rules as buy; the user receives Toman net of fee or spread.

**US-5 Convert.** As a user I exchange one asset for another without selling first.
- One transaction record; both balances change together; 1% fee.

**US-6 Withdraw.** As a user I withdraw Toman.
- The amount cannot be spent while pending; rejection or cancel returns it.

**US-7 Review.** As an admin I process requests.
- Each request can be decided only once, even with two admins clicking together.

**US-8 Sessions.** As a user I end other sessions, and they stop working at once.

## 9. MVP boundaries

| MUST | SHOULD (cut first if time runs out) |
|---|---|
| FR-A1–A5, FR-M1–M4, FR-W1–W5, FR-T1–T4, FR-D1–D6, ledger, security, tests | Chart indicators, FR-A6, landing page polish, admin volume statistics |

The SHOULD column is PROPOSED; nothing is cut without owner approval.
