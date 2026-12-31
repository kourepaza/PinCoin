import { describe, expect, it } from 'vitest';
import { collectSecretValues, passwordProblems, validateEnv } from './env.js';

const VALID_ENV: Record<string, string> = {
  NODE_ENV: 'development',
  PORT: '3000',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/pincoin?replicaSet=rs0',
  JWT_SECRET: 'a'.repeat(48),
  WEB_ORIGIN: 'http://localhost:3001',
  MAIL_FROM: 'PinCoin <no-reply@example.com>',
  ADMIN_EMAIL: 'admin@example.com',
  ADMIN_PASSWORD: 'Str0ngPass',
  CRYPTO_SOURCE_URL: 'https://api.nobitex.ir',
  METALS_SOURCE_URL: 'https://api.gold-api.com',
};

function errorsFor(overrides: Record<string, string | undefined>): string {
  const env = { ...VALID_ENV, ...overrides };
  for (const key of Object.keys(env)) if (env[key] === undefined) delete env[key];
  try {
    validateEnv(env);
  } catch (error) {
    return (error as Error).message;
  }
  return '';
}

describe('validateEnv', () => {
  it('accepts a complete development environment and applies defaults', () => {
    const env = validateEnv(VALID_ENV);
    expect(env.PORT).toBe(3000);
    expect(env.PRICE_POLL_SECONDS).toBe(45);
    expect(env.PRICE_STALE_SECONDS).toBe(135);
    expect(env.RESEND_API_KEY).toBeUndefined();
    expect(env.FX_FALLBACK_RATE).toBeUndefined();
  });

  it('defaults NODE_ENV to development and derives stale from the poll interval', () => {
    const env = validateEnv({ ...VALID_ENV, NODE_ENV: undefined, PRICE_POLL_SECONDS: '30' });
    expect(env.NODE_ENV).toBe('development');
    expect(env.PRICE_STALE_SECONDS).toBe(90);
  });

  it('lets an explicit PRICE_STALE_SECONDS override the derived default', () => {
    const env = validateEnv({ ...VALID_ENV, PRICE_STALE_SECONDS: '200' });
    expect(env.PRICE_STALE_SECONDS).toBe(200);
  });

  it('reports every missing required variable by name', () => {
    const message = errorsFor({
      MONGODB_URI: undefined,
      JWT_SECRET: undefined,
      MAIL_FROM: undefined,
      ADMIN_EMAIL: undefined,
    });
    expect(message).toContain('MONGODB_URI: is required');
    expect(message).toContain('JWT_SECRET: is required');
    expect(message).toContain('MAIL_FROM: is required');
    expect(message).toContain('ADMIN_EMAIL: is required');
  });

  it('treats whitespace-only values as missing', () => {
    expect(errorsFor({ WEB_ORIGIN: '   ' })).toContain('WEB_ORIGIN: is required');
  });

  it('rejects a malformed MongoDB URI and accepts mongodb+srv', () => {
    expect(errorsFor({ MONGODB_URI: 'http://localhost:27017' })).toContain('MONGODB_URI');
    expect(() =>
      validateEnv({ ...VALID_ENV, MONGODB_URI: 'mongodb+srv://cluster.example.com/pincoin' }),
    ).not.toThrow();
  });

  it('rejects a short JWT secret', () => {
    expect(errorsFor({ JWT_SECRET: 'short' })).toContain('JWT_SECRET: must be at least 32');
  });

  it('rejects WEB_ORIGIN with a path, query or bad scheme', () => {
    expect(errorsFor({ WEB_ORIGIN: 'http://localhost:3001/app' })).toContain('WEB_ORIGIN');
    expect(errorsFor({ WEB_ORIGIN: 'ftp://localhost:3001' })).toContain('WEB_ORIGIN');
    expect(errorsFor({ WEB_ORIGIN: 'not a url' })).toContain('WEB_ORIGIN');
    expect(validateEnv({ ...VALID_ENV, WEB_ORIGIN: 'http://localhost:3001/' }).WEB_ORIGIN).toBe(
      'http://localhost:3001',
    );
  });

  it('requires a valid port', () => {
    expect(errorsFor({ PORT: 'abc' })).toContain('PORT');
    expect(errorsFor({ PORT: '70000' })).toContain('PORT');
    expect(validateEnv({ ...VALID_ENV, PORT: '8080' }).PORT).toBe(8080);
  });

  it('validates MAIL_FROM in both plain and named forms', () => {
    expect(errorsFor({ MAIL_FROM: 'not-an-email' })).toContain('MAIL_FROM');
    expect(validateEnv({ ...VALID_ENV, MAIL_FROM: 'no-reply@example.com' }).MAIL_FROM).toBe(
      'no-reply@example.com',
    );
    expect(() => validateEnv({ ...VALID_ENV, MAIL_FROM: 'PinCoin <careers@ex.co>' })).not.toThrow();
  });

  it('rejects an invalid ADMIN_EMAIL', () => {
    expect(errorsFor({ ADMIN_EMAIL: 'admin' })).toContain('ADMIN_EMAIL');
  });

  it('rejects a weak ADMIN_PASSWORD with every failing rule listed', () => {
    const message = errorsFor({ ADMIN_PASSWORD: 'weak' });
    expect(message).toContain('at least 8 characters');
    expect(message).toContain('upper-case');
    expect(message).toContain('a number');
    expect(message).not.toContain('lower-case');
    expect(errorsFor({ ADMIN_PASSWORD: 'ALLUPPER123' })).toContain('lower-case');
    expect(errorsFor({ ADMIN_PASSWORD: 'alllower123' })).toContain('upper-case');
    expect(errorsFor({ ADMIN_PASSWORD: 'NoDigitsHere' })).toContain('a number');
  });

  it('validates provider URLs', () => {
    expect(errorsFor({ CRYPTO_SOURCE_URL: 'nobitex' })).toContain('CRYPTO_SOURCE_URL');
    expect(errorsFor({ METALS_SOURCE_URL: 'ftp://gold-api.com' })).toContain('METALS_SOURCE_URL');
  });

  it('requires RESEND_API_KEY only in production (SEC-7)', () => {
    expect(errorsFor({ NODE_ENV: 'production' })).toContain('RESEND_API_KEY');
    expect(() =>
      validateEnv({ ...VALID_ENV, NODE_ENV: 'production', RESEND_API_KEY: 're_test_key_123456' }),
    ).not.toThrow();
    expect(() => validateEnv({ ...VALID_ENV, NODE_ENV: 'test' })).not.toThrow();
  });

  it('validates FX_FALLBACK_RATE as a positive number', () => {
    expect(errorsFor({ FX_FALLBACK_RATE: '0' })).toContain('FX_FALLBACK_RATE');
    expect(errorsFor({ FX_FALLBACK_RATE: '-5' })).toContain('FX_FALLBACK_RATE');
    expect(errorsFor({ FX_FALLBACK_RATE: '1e5' })).toContain('FX_FALLBACK_RATE');
    expect(validateEnv({ ...VALID_ENV, FX_FALLBACK_RATE: '620000.5' }).FX_FALLBACK_RATE).toBe(
      '620000.5',
    );
  });

  it('keeps PRICE_POLL_SECONDS within 30–60 (D-16) and stale seconds positive', () => {
    expect(errorsFor({ PRICE_POLL_SECONDS: '10' })).toContain('PRICE_POLL_SECONDS');
    expect(errorsFor({ PRICE_POLL_SECONDS: '61' })).toContain('PRICE_POLL_SECONDS');
    expect(errorsFor({ PRICE_POLL_SECONDS: '45.5' })).toContain('PRICE_POLL_SECONDS');
    expect(errorsFor({ PRICE_STALE_SECONDS: '0' })).toContain('PRICE_STALE_SECONDS');
    expect(validateEnv({ ...VALID_ENV, PRICE_POLL_SECONDS: '60' }).PRICE_POLL_SECONDS).toBe(60);
  });

  it('rejects an unknown NODE_ENV', () => {
    expect(errorsFor({ NODE_ENV: 'staging' })).toContain('NODE_ENV');
  });
});

describe('passwordProblems', () => {
  it('accepts a password meeting D-20 and rejects one over 128 characters', () => {
    expect(passwordProblems('Abcdefg1')).toEqual([]);
    expect(passwordProblems(`Ab1${'a'.repeat(126)}`)).toContain('must be at most 128 characters');
  });
});

describe('collectSecretValues', () => {
  it('returns only the configured secrets that have values', () => {
    const values = collectSecretValues((key) =>
      ({ JWT_SECRET: 'jwt-secret', ADMIN_PASSWORD: '', MONGODB_URI: undefined })[key],
    );
    expect(values).toEqual(['jwt-secret']);
  });
});
