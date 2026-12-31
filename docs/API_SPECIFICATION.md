# PinCoin — API Specification

Base path `/api/v1`. JSON. Auth by HttpOnly cookies. Money, prices and quantities are **decimal strings**. Times are ISO 8601 UTC.

Auth column: **–** public, **U** signed-in user, **A** admin.

## Conventions

- Money-moving `POST`s require header `Idempotency-Key: <uuid>`.
- Lists accept `page` (default 1) and `limit` (default 20, max 100) and return `{ items, page, limit, total }`.
- State-changing requests must come from `WEB_ORIGIN`.
- Unknown body fields are rejected.

Error shape:
```json
{ "statusCode": 409, "code": "INSUFFICIENT_BALANCE", "message": "…", "details": {} }
```

| Status | Codes |
|---|---|
| 400 | `VALIDATION_ERROR`, `OTP_INVALID`, `OTP_EXPIRED` |
| 401 | `UNAUTHENTICATED`, `INVALID_CREDENTIALS`, `REFRESH_REUSED` |
| 403 | `FORBIDDEN`, `EMAIL_NOT_VERIFIED`, `ACCOUNT_DISABLED` |
| 404 | `NOT_FOUND` |
| 409 | `INSUFFICIENT_BALANCE`, `QUOTE_EXPIRED`, `QUOTE_USED`, `INVALID_STATE`, `ALREADY_EXISTS`, `IDEMPOTENCY_CONFLICT`, `REVERSAL_NOT_POSSIBLE` |
| 422 | `AMOUNT_BELOW_MIN`, `AMOUNT_ABOVE_MAX`, `INVALID_PRECISION`, `ASSET_DISABLED` |
| 429 | `RATE_LIMITED` |
| 500 | `INTERNAL_ERROR` (generic message only; no stack trace or internal detail) |
| 503 | `PRICE_UNAVAILABLE` (stale or failed feed), `SERVICE_UNAVAILABLE` (`/health` when the database does not answer) |

## Auth

| Method, path | Auth | Request | Response |
|---|---|---|---|
| POST `/auth/register` | – | `{username, email, password}` | 202 `{email}` |
| POST `/auth/verify-otp` | – | `{email, code}` | 200 user; sets cookies |
| POST `/auth/resend-otp` | – | `{email}` | 202 |
| POST `/auth/login` | – | `{email, password}` | 200 user; sets cookies |
| POST `/auth/refresh` | refresh cookie | – | 204; rotates cookies |
| POST `/auth/logout` | U | – | 204 |
| POST `/auth/logout-all` | U | – | 204 |
| POST `/auth/forgot-password` | – | `{email}` | 202 always |
| POST `/auth/reset-password` | – | `{email, code, newPassword}` | 204 |
| POST `/auth/change-password` | U | `{currentPassword, newPassword}` | 204 |
| GET `/auth/me` | U | – | `{id, username, email, role}` |
| GET `/auth/sessions` | U | – | `[{id, userAgent, ip, lastUsedAt, current}]` |
| DELETE `/auth/sessions/:id` | U | – | 204 (own sessions only) |

Validation: username 3–30 of `a-z A-Z 0-9 _` **(P)**; password per D-20, max 128; code is 6 digits.

## Market

| Method, path | Auth | Response |
|---|---|---|
| GET `/market/assets` | – | `[{code, nameFa, nameEn, kind, unit, decimals, enabled}]` |
| GET `/market/prices` | – | `{fxRate, items:[{code, usd, toman, buyToman, sellToman, change24h, updatedAt, state, tradable}]}` |

`fxRate` is `R`, the USDT-based Toman rate (D-32). `state` is per asset; see BUSINESS_RULES.md §5.
| GET `/market/stream` | – | SSE, event `prices`, same body |
| GET `/market/assets/:code/candles?range=1D&currency=toman` | – | `[{time, open, high, low, close}]` |

## Trading

| Method, path | Auth | Request | Response |
|---|---|---|---|
| POST `/trading/quotes` | U | `{type:'buy'|'sell'|'convert', fromAsset, toAsset, amount}` | 201 `{quoteId, fromAsset, fromAmount, toAsset, toAmount, grossToman, feeToman, spreadToman, residualToman, expiresAt}` |
| POST `/trading/execute` | U | `{quoteId}` + Idempotency-Key | 201 transaction |

`amount` is the asset quantity: the asset to receive for `buy`, the asset to give for `sell` and `convert` **(P)**.

## Wallet

| Method, path | Auth | Request | Response |
|---|---|---|---|
| GET `/wallet` | U | – | `{balances:[{assetCode, available, held, valueToman}], totalToman, totalUsd}` |
| GET `/transactions?type&status&from&to` | U | – | list of own transactions |
| GET `/transactions/:id` | U | – | transaction (own only) |
| POST `/wallet/deposits` | U | `{amount}` + Idempotency-Key | 201 pending transaction |
| POST `/wallet/withdrawals` | U | `{amount}` + Idempotency-Key | 201 pending transaction |
| POST `/transactions/:id/cancel` | U | – | 200 transaction |

## Admin

| Method, path | Request | Response |
|---|---|---|
| GET `/admin/stats` | – | `{totalUsers, tomanVolume, assetVolume[], pendingDeposits, pendingWithdrawals, recent[]}` |
| GET `/admin/users?search` | – | list |
| GET `/admin/users/:id` | – | user, balances, recent transactions |
| PATCH `/admin/users/:id/status` | `{isActive}` | user |
| POST `/admin/users/:id/logout` | – | 204 |
| POST `/admin/users/:id/adjustments` | `{assetCode, direction, amount, reason}` + Idempotency-Key | 201 transaction |
| GET `/admin/transactions?type&status&userId&from&to` | – | list |
| POST `/admin/transactions/:id/approve` | – | transaction |
| POST `/admin/transactions/:id/reject` | `{reason}` | transaction |
| POST `/admin/transactions/:id/reverse` | `{reason}` | 201 reversal transaction |
| GET `/admin/assets` | – | list with feed state |
| PATCH `/admin/assets/:code` | `{enabled}` | asset |
| GET `/admin/market/status` | – | `[{source, state, lastSuccessAt, lastError}]` |

All admin routes require role **A**. An admin cannot deactivate their own account. Fees have no endpoint.

## Health

GET `/health` (public): database reachability.
