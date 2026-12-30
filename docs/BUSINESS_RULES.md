# PinCoin — Business Rules

Open items (OI-n) are in [DECISIONS.md](DECISIONS.md). Rules marked **(P)** are PROPOSED.

## 1. Units

| Asset | Stored as | Display decimals |
|---|---|---|
| Toman (`IRT`) | integer Toman | 0 |
| Crypto, USDT | integer 0.00000001 units | 8 |
| Gold, silver | integer 0.0001 troy ounce | 4 |

Decimals are read from the asset record, never hard-coded. Amounts with more decimals than allowed are refused. **(P)** Trailing zeros are hidden on screen.

## 2. Pricing

- `R` = Toman per 1 USD = the Nobitex `usdt-rls` latest price ÷ 10 (1 USDT = 1 USD). It arrives in the same request as the coin prices.
- `P` = mid price of an asset in Toman = `priceUSD × R`, kept unrounded during calculation.
- Metals: `priceUSD` is per **troy ounce**.
- Coins: `priceUSD` = the Nobitex USDT price. USDT itself: `priceUSD = 1`, so its Toman price is `R`.

| Asset group | Buy price | Sell price | Explicit fee |
|---|---|---|---|
| Crypto (not USDT) | `P` | `P` | 1% |
| Gold, silver, USDT | `P × 1.005` | `P × 0.995` | none |
| Conversion (any pair) | mid `P` on both sides **(P, OI-8)** | | 1% |

## 3. Formulas

`q` = asset quantity. **(P)** Rounding always favours the platform for the single rounding step: what the user pays rounds up, what the user receives rounds down.

**Crypto buy**
```
G    = ceil(q × P)
fee  = ceil(G × 0.01)
user pays G + fee Toman, receives q
```
**Crypto sell**
```
G    = floor(q × P)
fee  = ceil(G × 0.01)
user gives q, receives G − fee Toman
```
**Gold / silver / USDT**
```
buy:  user pays    ceil (q × P × 1.005)
sell: user receives floor(q × P × 0.995)
```
**Convert A → B** **(P)**
```
V        = floor(qA × PA)                  Toman value given
fee      = ceil(V × 0.01)
qB       = floorTo((V − fee) / PB, decimalsB)
residual = (V − fee) − ceil(qB × PB)       returned to the user's Toman balance
```
The residual is the part too small to buy one more unit of B; it belongs to the user. If `qB` is 0, refuse the conversion.

**Examples** (R = 300,000 is an example, not a live rate)

| Case | Result |
|---|---|
| Buy 0.50 ETH at $2,000 | G = 300,000,000; fee = 3,000,000; pays 303,000,000 |
| Sell 0.50 ETH at $2,000 | G = 300,000,000; fee = 3,000,000; receives 297,000,000 |
| Buy 0.10 oz gold at $3,500 | pays 105,525,000 |
| Sell 0.10 oz gold at $3,500 | receives 104,475,000 |
| Convert 0.50 ETH → gold at those prices | V = 300,000,000; fee = 3,000,000; receives 0.2828 oz (296,940,000) + 60,000 Toman residual |

## 4. Limits and eligibility

- USD value of a trade = `q × priceUSD` (conversion: the source side). Allowed: `10 ≤ value ≤ 1,000,000`.
- Deposits and withdrawals use `amount / R` against the same limits **(P, OI-12)**.
- A trade is refused if: asset disabled; price or FX stale or failed; balance too low; value outside limits; account inactive; quote expired **(P, OI-9)**. No partial fills.

## 5. Price freshness

- Feed state per source (crypto, metals, FX): `fresh`, `stale`, `failed`. Threshold: OI-7.
- A crypto feed problem blocks crypto and USDT; a metals problem blocks gold and silver; an **FX problem blocks all trading**. Conversion needs both sides fresh.
- Because `R` comes from the same Nobitex request as the coin prices, a Nobitex failure marks both crypto and FX stale, which blocks all trading.
- A configured fallback FX rate may only be used to display prices; it never enables trading.

## 6. Wallet

- One wallet per user with a balance per asset. Balances never go negative.
- System accounts: `FEE` (platform wallet), `HOUSE` (counterparty of every trade), `EXTERNAL` (outside world). `HOUSE` and `EXTERNAL` may be negative. **(P)** The MVP has no inventory limit.

## 7. Transaction lifecycle

| Type | States |
|---|---|
| buy, sell, convert, adjustment, reversal | `completed` or `failed` (decided in one database transaction) |
| deposit, withdrawal | `pending` → `completed` \| `rejected` \| `cancelled` |
| any completed (except reversal) | → `reversed` |

- **Deposit:** pending moves nothing; approval moves `EXTERNAL → user`.
- **Withdrawal:** request moves `user → user hold`; approval `hold → EXTERNAL`; reject or cancel `hold → user`.
- **Cancel:** owner only, pending only.
- **Failure:** nothing is posted; the record is kept with a reason.
- **Reversal:** admin only, with reason. A new transaction posts the exact opposite entries at the original amounts, not current prices. Refused if any balance would go negative **(P, OI-13)**. A transaction is reversed at most once.
- **Adjustment:** admin only, with reason, between `HOUSE` and the user.

## 8. Ledger entries

`credit` increases an account, `debit` decreases it. For every transaction, **for each asset**, total debits equal total credits.

| Operation | Entries |
|---|---|
| Buy | user −(G+fee) IRT; HOUSE +G IRT; FEE +fee IRT; HOUSE −q; user +q |
| Sell | user −q; HOUSE +q; HOUSE −G IRT; user +(G−fee) IRT; FEE +fee IRT |
| Spread trade | as above without the FEE line; spread stays in HOUSE and is recorded on the transaction |
| Convert | user −qA; HOUSE +qA; HOUSE −qB; user +qB; HOUSE −(fee+residual) IRT; FEE +fee IRT; user +residual IRT |

## 9. Financial invariants (must always hold)

1. Each transaction balances per asset.
2. Each stored balance equals the sum of its ledger entries.
3. No user or hold balance is below zero.
4. Ledger entries are never edited or deleted.
5. One idempotency key produces at most one transaction.
6. A pending request is decided exactly once.
7. `FEE` balance equals all fees charged minus fees reversed.
