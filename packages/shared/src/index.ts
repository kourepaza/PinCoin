/**
 * Shared types, enums and constants for PinCoin.
 * Single source of truth imported by both apps/web and apps/api.
 *
 * Sources: BUSINESS_RULES.md, DATABASE_SCHEMA.md, API_SPECIFICATION.md, DECISIONS.md.
 * Money, prices and quantities cross the API as exact decimal strings (API_SPECIFICATION.md);
 * the API converts them to BigInt in the asset's smallest unit (T-02).
 */

// ---------- Domain enums ----------

export const USER_ROLES = ['user', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** Matches the `assets.kind` values in DATABASE_SCHEMA.md. `fiat` is Toman (IRT). */
export const ASSET_KINDS = ['fiat', 'crypto', 'stablecoin', 'metal'] as const;
export type AssetKind = (typeof ASSET_KINDS)[number];

export const ASSET_UNITS = ['toman', 'coin', 'troy_ounce'] as const;
export type AssetUnit = (typeof ASSET_UNITS)[number];

/** BUSINESS_RULES.md §7: adjustment and reversal are transaction types. */
export const TRANSACTION_TYPES = [
  'deposit',
  'withdrawal',
  'buy',
  'sell',
  'convert',
  'adjustment',
  'reversal',
] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

/** BUSINESS_RULES.md §7 and DATABASE_SCHEMA.md `transactions.status`. */
export const TRANSACTION_STATUSES = [
  'pending',
  'completed',
  'failed',
  'rejected',
  'cancelled',
  'reversed',
] as const;
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

export const LEDGER_DIRECTIONS = ['debit', 'credit'] as const;
export type LedgerDirection = (typeof LEDGER_DIRECTIONS)[number];

export const ACCOUNT_OWNER_TYPES = ['user', 'system'] as const;
export type AccountOwnerType = (typeof ACCOUNT_OWNER_TYPES)[number];

export const ACCOUNT_BUCKETS = ['available', 'hold'] as const;
export type AccountBucket = (typeof ACCOUNT_BUCKETS)[number];

export const SYSTEM_ACCOUNTS = ['FEE', 'HOUSE', 'EXTERNAL'] as const;
export type SystemAccountId = (typeof SYSTEM_ACCOUNTS)[number];

export const FEED_STATES = ['fresh', 'stale', 'failed'] as const;
export type FeedState = (typeof FEED_STATES)[number];

export const FEED_SOURCES = ['crypto', 'metals', 'fx'] as const;
export type FeedSource = (typeof FEED_SOURCES)[number];

export const CANDLE_INTERVALS = ['5m', '1h', '1d'] as const;
export type CandleInterval = (typeof CANDLE_INTERVALS)[number];

export const OTP_PURPOSES = ['register', 'reset'] as const;
export type OtpPurpose = (typeof OTP_PURPOSES)[number];

export const TRADE_TYPES = ['buy', 'sell', 'convert'] as const;
export type TradeType = (typeof TRADE_TYPES)[number];

// ---------- Core entities (DATABASE_SCHEMA.md / API_SPECIFICATION.md) ----------

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  emailVerifiedAt: string | null; // ISO 8601 UTC
  createdAt: string;
}

export interface Asset {
  code: string; // '_id', e.g. 'BTC', 'XAU', 'IRT'
  nameFa: string;
  nameEn: string;
  kind: AssetKind;
  unit: AssetUnit;
  decimals: number;
  providerId?: string;
  enabled: boolean;
  sortOrder: number;
}

/** Price snapshot recorded on a transaction; decimal strings. */
export interface PriceSnapshot {
  fromUsd: string;
  toUsd: string;
  fxRate: string;
  at: string; // ISO 8601 UTC
}

/** One row of the append-only `ledgerEntries` collection. */
export interface LedgerEntry {
  id: string;
  transactionId: string;
  accountId: string;
  assetCode: string;
  direction: LedgerDirection;
  /** Always > 0, smallest unit of assetCode, decimal string. */
  amount: string;
  balanceAfter: string;
  createdAt: string;
}

/** A stored balance; only LedgerService changes these (SYSTEM_ARCHITECTURE.md §3). */
export interface Account {
  id: string;
  ownerType: AccountOwnerType;
  ownerId: string; // userId, or 'FEE' | 'HOUSE' | 'EXTERNAL'
  bucket: AccountBucket;
  assetCode: string;
  balance: string;
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  status: TransactionStatus;
  fromAsset?: string;
  fromAmount?: string;
  toAsset?: string;
  toAmount?: string;
  grossToman?: string;
  feeToman?: string;
  spreadToman?: string;
  residualToman?: string;
  usdValue?: string;
  priceSnapshot?: PriceSnapshot;
  idempotencyKey?: string;
  quoteId?: string;
  reversalOf?: string;
  reversedBy?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reason?: string;
  failureCode?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Quote {
  id: string;
  userId: string;
  type: TradeType;
  fromAsset: string;
  toAsset: string;
  fromAmount: string;
  toAmount: string;
  grossToman: string;
  feeToman: string;
  spreadToman: string;
  residualToman: string;
  priceSnapshot: PriceSnapshot;
  expiresAt: string;
  usedAt?: string;
}

// ---------- Market API shapes ----------

export interface MarketPriceItem {
  code: string;
  usd: string;
  toman: string;
  buyToman: string;
  sellToman: string;
  change24h: string;
  updatedAt: string;
  state: FeedState;
  tradable: boolean;
}

export interface MarketPrices {
  fxRate: string;
  items: MarketPriceItem[];
}

export interface WalletBalance {
  assetCode: string;
  available: string;
  held: string;
  valueToman: string;
}

export interface WalletSummary {
  balances: WalletBalance[];
  totalToman: string;
  totalUsd: string;
}

// ---------- Constants ----------

export const IRT_ASSET_CODE = 'IRT';
/** `prices._id` used for the USD→Toman rate R (D-32). */
export const FX_CODE = 'FX';

/**
 * D-11 / BUSINESS_RULES.md §1. Defaults for seeding and validation checks.
 * Runtime code reads `asset.decimals` from the asset record, never hard-codes these.
 */
export const DECIMALS_BY_KIND: Readonly<Record<AssetKind, number>> = {
  fiat: 0,
  crypto: 8,
  stablecoin: 8,
  metal: 4,
};

/**
 * D-06: 1% on crypto buy/sell and on conversions.
 * D-07: 0.5% spread per side on gold, silver and USDT, with no separate fee.
 * Exact decimal strings so callers can pass them straight to decimal.js (T-02).
 */
export const FEE_RATES = {
  crypto: '0.01',
  conversion: '0.01',
  spreadPerSide: '0.005',
} as const;

/** D-10 / BUSINESS_RULES.md §4: USD value per transaction. */
export const TX_LIMITS = {
  minUsd: 10,
  maxUsd: 1_000_000,
} as const;

/** OI-9 recommendation: a server quote is valid for 15 s. */
export const QUOTE_TTL_SECONDS = 15;

/** D-21 / SEC-8. */
export const TOKEN_TTL = {
  accessSeconds: 60 * 60, // 1 hour
  refreshSeconds: 60 * 60 * 24 * 30, // 30 days
} as const;

/** D-16: poll every 30–60 s. */
export const DEFAULT_PRICE_POLL_SECONDS = 45;

/**
 * OI-7 recommendation: stale after 3 × poll interval.
 * With PRICE_STALE_SECONDS configured explicitly, that value wins.
 */
export const STALE_POLL_MULTIPLIER = 3;
export const DEFAULT_PRICE_STALE_SECONDS = DEFAULT_PRICE_POLL_SECONDS * STALE_POLL_MULTIPLIER; // 135

// ---------- API errors (API_SPECIFICATION.md) ----------

export const ERROR_CODES = [
  'VALIDATION_ERROR',
  'OTP_INVALID',
  'OTP_EXPIRED',
  'UNAUTHENTICATED',
  'INVALID_CREDENTIALS',
  'REFRESH_REUSED',
  'FORBIDDEN',
  'EMAIL_NOT_VERIFIED',
  'ACCOUNT_DISABLED',
  'NOT_FOUND',
  'INSUFFICIENT_BALANCE',
  'QUOTE_EXPIRED',
  'QUOTE_USED',
  'INVALID_STATE',
  'ALREADY_EXISTS',
  'IDEMPOTENCY_CONFLICT',
  'REVERSAL_NOT_POSSIBLE',
  'AMOUNT_BELOW_MIN',
  'AMOUNT_ABOVE_MAX',
  'INVALID_PRECISION',
  'ASSET_DISABLED',
  'RATE_LIMITED',
  'PRICE_UNAVAILABLE',
  /** Unhandled server error (500). Never carries internal details. */
  'INTERNAL_ERROR',
  /** A dependency the request needs is down, e.g. `/health` when MongoDB does not answer. */
  'SERVICE_UNAVAILABLE',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export interface ApiError {
  statusCode: number;
  code: ErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

// ---------- Utility types ----------

export type Result<T, E = Error> =
  | { ok: true; value: T }
  | { ok: false; error: E };
