# PinCoin — Security Requirements

Values marked **(P)** are PROPOSED.

## 1. Authentication
- SEC-1 Passwords: at least 8 characters with upper case, lower case and a number; hashed with Argon2id.
- SEC-2 Unverified accounts cannot log in.
- SEC-3 Login, registration and reset do not reveal whether an email exists. **(P)** Registering an existing email sends a notice to that address instead of an error; a taken username may be reported.
- SEC-4 Password reset and password change end all other sessions; reset ends all.

## 2. OTP
- SEC-5 6 digits from a secure random source; stored hashed; single use; expires after 5 minutes.
- SEC-6 **(P)** 5 wrong attempts invalidate the code; 60 s between sends; 5 sends per email per hour.
- SEC-7 The console fallback works only when `NODE_ENV` is not `production`. **(P)** In production a missing mail key stops startup.

## 3. Tokens and sessions
- SEC-8 Access 1 h; refresh 30 days, rotated on every use, stored hashed.
- SEC-9 Reusing a rotated refresh token revokes that session. **(P)** Allow a 10 s grace period for parallel requests.
- SEC-10 Cookies: HttpOnly, Secure, SameSite=Lax; refresh cookie limited to the auth path.
- SEC-11 Session and account status are checked on every request.
- SEC-12 CSRF: SameSite plus `Origin` check on state-changing requests.

## 4. Authorization
- SEC-13 Deny by default; a guard on every non-public route.
- SEC-14 Users reach only their own data; owner id comes from the token, never from the request.
- SEC-15 Admin routes require the admin role, checked in the database. No endpoint can grant that role.
- SEC-16 First admin comes from environment variables, created only if missing; no default password.

## 5. Rate limiting
| Target | Limit |
|---|---|
| Login | 5 per 15 min per IP and email |
| OTP send, verify, reset | SEC-6 and 10 per 15 min per IP **(P)** |
| Trading and money requests | 30 per minute per user **(P)** |
| Other API | 120 per minute per IP **(P)** |

Behind a proxy, configure trusted proxy hops so client IPs are correct and cannot be forged.

## 6. Input and output
- SEC-17 Validate every input with DTOs; reject unknown fields; never pass request objects into database queries.
- SEC-18 Amounts are strings matching a strict number pattern, within the asset's decimals and positive.
- SEC-19 Security headers and a content security policy; CORS limited to `WEB_ORIGIN`.

## 7. Financial security
- SEC-20 Prices, fees and totals are computed only on the server.
- SEC-21 Atomic transactions, conditional balance updates, idempotency keys.
- SEC-22 No trading on stale or failed prices; reject implausible price jumps.
- SEC-23 Admin actions (status, adjust, approve, reject, reverse, asset toggle) are written to the audit log with actor and reason.
- SEC-24 Ledger and audit records are append-only.

## 8. Sensitive data
- SEC-25 Secrets only in environment variables; `.env` is never committed.
- SEC-26 Logs never contain passwords, tokens, OTPs (except SEC-7) or API keys.
- SEC-27 HTTPS everywhere in production; database not exposed publicly, with authentication.

## 9. Dependencies and scope
- SEC-28 `npm audit` shows no critical or high issue at release (currently 48 findings, OI-6).
- Not in the MVP: two-factor login, KYC, anti-money-laundering checks, penetration test. These are required before handling real money (OI-14).
