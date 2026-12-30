# PinCoin — Database Schema (MongoDB)

Money fields are `Long` (smallest unit of the asset), read and written as `BigInt`. Prices and rates are `Decimal128`. All collections have `createdAt` and `updatedAt` unless noted. Rules: [BUSINESS_RULES.md](BUSINESS_RULES.md).

## users
```
_id, username, email (lowercased), passwordHash,
role: 'user'|'admin', isActive, emailVerifiedAt
```
Indexes: unique `email`; unique `username` (case-insensitive collation).

## otps
```
_id, email, purpose: 'register'|'reset', codeHash, attempts, expiresAt, consumedAt, lastSentAt
```
Indexes: unique `{email, purpose}`; TTL on `expiresAt`.

## sessions
```
_id, userId, refreshHash, previousRefreshHashes[], userAgent, ip,
lastUsedAt, expiresAt, revokedAt
```
Indexes: `userId`; unique `refreshHash`; `previousRefreshHashes`; TTL on `expiresAt`.

## assets
```
_id: code ('BTC', 'XAU', 'IRT'), nameFa, nameEn, kind: 'fiat'|'crypto'|'stablecoin'|'metal',
decimals, unit: 'coin'|'troy_ounce'|'toman', providerId, enabled, sortOrder
```

## accounts (stored balances)
```
_id, ownerType: 'user'|'system', ownerId: userId | 'FEE' | 'HOUSE' | 'EXTERNAL',
bucket: 'available'|'hold', assetCode, balance: Long
```
Indexes: unique `{ownerType, ownerId, bucket, assetCode}`.
Constraint: for `ownerType: 'user'` every decrease uses the filter `balance >= amount`.
A user's "wallet" is the set of their accounts.

## transactions
```
_id, userId, type: 'deposit'|'withdrawal'|'buy'|'sell'|'convert'|'adjustment'|'reversal',
status: 'pending'|'completed'|'failed'|'rejected'|'cancelled'|'reversed',
fromAsset, fromAmount, toAsset, toAmount,
grossToman, feeToman, spreadToman, residualToman, usdValue,
priceSnapshot: { fromUsd, toUsd, fxRate, at },
idempotencyKey, quoteId,
reversalOf, reversedBy,
reviewedBy, reviewedAt, reason, failureCode
```
Indexes: `{userId, createdAt:-1}`; `{status, type, createdAt:-1}`; `{createdAt:-1}`;
unique `{userId, idempotencyKey}` (partial: key exists); unique `reversalOf` (partial).

## ledgerEntries (append-only)
```
_id, transactionId, accountId, assetCode, direction: 'debit'|'credit',
amount: Long (> 0), balanceAfter: Long, createdAt
```
Indexes: `transactionId`; `{accountId, createdAt:-1}`.
The application exposes no update or delete for this collection.

## quotes
```
_id, userId, type, fromAsset, toAsset, fromAmount, toAmount, grossToman, feeToman,
spreadToman, residualToman, priceSnapshot, expiresAt, usedAt
```
Index: TTL on `expiresAt` (with a grace period).

## prices (latest, one per asset plus 'FX')
```
_id: assetCode | 'FX', priceUsd (or rate), change24h, sourceTime, fetchedAt, lastError
```

## candles
```
_id, assetCode, interval: '5m'|'1h'|'1d', openTime, open, high, low, close (USD), fxClose
```
Indexes: unique `{assetCode, interval, openTime}`. Retention **(P)**: TTL 7 days for `5m`, 90 days for `1h`, none for `1d`.

## auditLogs (append-only)
```
_id, actorId, action, targetType, targetId, reason, before, after, ip, createdAt
```
Indexes: `{createdAt:-1}`; `{targetType, targetId}`. No viewer in the MVP.

## Consistency

- One MongoDB multi-document transaction covers: transaction record, balance updates, ledger entries, quote use, audit entry. Replica set required.
- Seed: 20 assets plus IRT, system accounts, first admin. Seeding is safe to repeat.
- Changing `decimals` after data exists requires a migration.
