/**
 * Shared types & constants for PinCoin.
 * Single source of truth imported by both apps/web and apps/api.
 */

// ---------- Domain enums ----------

export type UserRole = 'user' | 'admin';

export type AssetKind = 'crypto' | 'metal' | 'stablecoin';

export type TransactionType =
  | 'deposit'
  | 'withdrawal'
  | 'buy'
  | 'sell'
  | 'convert';

export type TransactionStatus =
  | 'pending'      // awaiting admin approval (deposits/withdrawals)
  | 'processing'   // in-flight
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'reversed';

export type LedgerEntryType = 'debit' | 'credit';

// ---------- Core entities ----------

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string; // ISO
}

export interface Asset {
  id: string;          // e.g. 'btc', 'xau', 'usdt'
  symbol: string;      // 'BTC', 'XAU', 'USDT'
  name: string;        // 'Bitcoin', 'Gold (Troy Ounce)', 'Tether'
  kind: AssetKind;
  /** Symbol used by upstream price provider, if different */
  providerId?: string;
  /** Precision for user-facing amounts */
  decimals: number;
  /** Whether trading is enabled */
  enabled: boolean;
  /** Display sort order */
  sortOrder: number;
}

export interface PriceQuote {
  assetId: string;
  /** Price in USD */
  usd: number;
  /** Price in Toman (computed via FX rate) */
  toman: number;
  /** USD→Toman rate used for this quote */
  fxRate: number;
  /** ISO timestamp of last successful fetch */
  updatedAt: string;
  /** True if quote is older than freshness threshold */
  stale: boolean;
}

export interface LedgerEntry {
  id: string;
  transactionId: string;
  walletId: string;
  assetId: string;        // 'IRT' for Toman
  amount: string;         // decimal as string to preserve precision
  type: LedgerEntryType;
  createdAt: string;
}

export interface Wallet {
  id: string;
  userId: string;
  /** Balances derived from ledger; cached for read performance */
  balances: Record<string, string>;
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  status: TransactionStatus;
  /** For buy/sell/convert: asset in, asset out, amounts */
  fromAsset?: string;
  toAsset?: string;
  fromAmount?: string;
  toAmount?: string;
  /** Fee amount & currency */
  feeAmount?: string;
  feeAsset?: string;
  /** For deposit/withdrawal: requested amount & asset */
  amount?: string;
  asset?: string;
  /** Price snapshot used (for audit) */
  priceSnapshot?: Record<string, number>;
  /** Admin who approved/rejected (for deposit/withdrawal) */
  reviewedBy?: string;
  reviewedAt?: string;
  rejectReason?: string;
  createdAt: string;
  updatedAt: string;
}

// ---------- Constants ----------

export const ASSET_TOMAN = 'IRT';

export const FEE_RATES = {
  cryptoTrade: 0.01,        // 1% on crypto buy/sell
  conversion: 0.01,         // 1% on asset-to-asset convert
  metalSpread: 0.005,       // 0.5% each side on metals buy/sell
} as const;

export const TX_LIMITS = {
  minUsd: 10,
  maxUsd: 1_000_000,
} as const;

export const TOKEN_TTL = {
  accessSeconds: 60 * 60,            // 1 hour
  refreshSeconds: 60 * 60 * 24 * 30, // 30 days
} as const;

export const PRICE_STALE_AFTER_SECONDS = 120; // 2 minutes
export const PRICE_POLL_INTERVAL_MS = 45_000; // 45s

// ---------- Utility types ----------

export type Result<T, E = Error> =
  | { ok: true; value: T }
  | { ok: false; error: E };
