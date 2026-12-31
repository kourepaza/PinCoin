import { describe, expect, it } from 'vitest';
import {
  ASSET_KINDS,
  DECIMALS_BY_KIND,
  DEFAULT_PRICE_POLL_SECONDS,
  DEFAULT_PRICE_STALE_SECONDS,
  ERROR_CODES,
  FEE_RATES,
  QUOTE_TTL_SECONDS,
  STALE_POLL_MULTIPLIER,
  TOKEN_TTL,
  TRANSACTION_STATUSES,
  TRANSACTION_TYPES,
  TX_LIMITS,
} from './index';

describe('shared constants match the docs', () => {
  it('transaction types include adjustment and reversal (BUSINESS_RULES §7)', () => {
    expect(TRANSACTION_TYPES).toEqual([
      'deposit',
      'withdrawal',
      'buy',
      'sell',
      'convert',
      'adjustment',
      'reversal',
    ]);
  });

  it('transaction statuses match DATABASE_SCHEMA.md (rejected, no processing)', () => {
    expect(TRANSACTION_STATUSES).toEqual([
      'pending',
      'completed',
      'failed',
      'rejected',
      'cancelled',
      'reversed',
    ]);
    expect(TRANSACTION_STATUSES).not.toContain('processing');
  });

  it('decimals match D-11: Toman 0, crypto/USDT 8, metals 4', () => {
    expect(ASSET_KINDS).toEqual(['fiat', 'crypto', 'stablecoin', 'metal']);
    expect(DECIMALS_BY_KIND).toEqual({ fiat: 0, crypto: 8, stablecoin: 8, metal: 4 });
  });

  it('fee rates match D-06 and D-07', () => {
    expect(FEE_RATES.crypto).toBe('0.01');
    expect(FEE_RATES.conversion).toBe('0.01');
    expect(FEE_RATES.spreadPerSide).toBe('0.005');
  });

  it('trade limits match D-10', () => {
    expect(TX_LIMITS).toEqual({ minUsd: 10, maxUsd: 1_000_000 });
  });

  it('stale threshold follows OI-7: 3 x poll interval', () => {
    expect(DEFAULT_PRICE_POLL_SECONDS).toBe(45);
    expect(STALE_POLL_MULTIPLIER).toBe(3);
    expect(DEFAULT_PRICE_STALE_SECONDS).toBe(
      DEFAULT_PRICE_POLL_SECONDS * STALE_POLL_MULTIPLIER,
    );
    expect(DEFAULT_PRICE_STALE_SECONDS).toBe(135);
  });

  it('token lifetimes match D-21', () => {
    expect(TOKEN_TTL.accessSeconds).toBe(3600);
    expect(TOKEN_TTL.refreshSeconds).toBe(30 * 24 * 60 * 60);
  });

  it('quote lifetime follows OI-9', () => {
    expect(QUOTE_TTL_SECONDS).toBe(15);
  });

  it('error codes are unique', () => {
    expect(new Set(ERROR_CODES).size).toBe(ERROR_CODES.length);
  });
});
