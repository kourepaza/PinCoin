/**
 * Startup validation of every environment variable in SYSTEM_ARCHITECTURE.md §8.
 * Runs as the ConfigModule `validate` hook, so a missing or malformed value stops
 * the process before any module (or database connection) is created.
 */

export const NODE_ENVS = ['development', 'test', 'production'] as const;
export type NodeEnv = (typeof NODE_ENVS)[number];

export interface AppEnv {
  NODE_ENV: NodeEnv;
  PORT: number;
  MONGODB_URI: string;
  JWT_SECRET: string;
  WEB_ORIGIN: string;
  RESEND_API_KEY?: string;
  MAIL_FROM: string;
  ADMIN_EMAIL: string;
  ADMIN_PASSWORD: string;
  CRYPTO_SOURCE_URL: string;
  METALS_SOURCE_URL: string;
  FX_FALLBACK_RATE?: string;
  PRICE_POLL_SECONDS: number;
  PRICE_STALE_SECONDS: number;
}

/** D-21 / shared constants: poll default and stale multiplier. Kept local so config has no runtime import. */
const DEFAULT_POLL_SECONDS = 45;
const STALE_POLL_MULTIPLIER = 3;
const MIN_POLL_SECONDS = 30; // D-16: update every 30–60 s
const MAX_POLL_SECONDS = 60;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAIL_FROM_NAMED_PATTERN = /^[^<>]+<([^\s@]+@[^\s@]+\.[^\s@]+)>$/;
const MONGODB_URI_PATTERN = /^mongodb(\+srv)?:\/\/[^\s/?#]+/;
const JWT_SECRET_MIN_LENGTH = 32;

type Raw = Record<string, unknown>;

function read(raw: Raw, key: string): string | undefined {
  const value = raw[key];
  if (value === undefined || value === null) return undefined;
  const trimmed = String(value).trim();
  return trimmed === '' ? undefined : trimmed;
}

function parseStrictInt(value: string): number | null {
  if (!/^-?\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname !== '';
  } catch {
    return false;
  }
}

/** D-20: at least 8 characters, upper and lower case, and a number. Max 128 per API_SPECIFICATION. */
export function passwordProblems(password: string): string[] {
  const problems: string[] = [];
  if (password.length < 8) problems.push('must be at least 8 characters');
  if (password.length > 128) problems.push('must be at most 128 characters');
  if (!/[A-Z]/.test(password)) problems.push('must contain an upper-case letter');
  if (!/[a-z]/.test(password)) problems.push('must contain a lower-case letter');
  if (!/[0-9]/.test(password)) problems.push('must contain a number');
  return problems;
}

export function validateEnv(raw: Raw): AppEnv {
  const errors: string[] = [];
  const fail = (key: string, message: string) => errors.push(`${key}: ${message}`);

  const nodeEnvRaw = read(raw, 'NODE_ENV') ?? 'development';
  const isProduction = nodeEnvRaw === 'production';
  if (!(NODE_ENVS as readonly string[]).includes(nodeEnvRaw)) {
    fail('NODE_ENV', `must be one of ${NODE_ENVS.join(', ')} (got "${nodeEnvRaw}")`);
  }

  let port = 3000;
  const portRaw = read(raw, 'PORT');
  if (portRaw !== undefined) {
    const parsed = parseStrictInt(portRaw);
    if (parsed === null || parsed < 1 || parsed > 65535) {
      fail('PORT', 'must be an integer between 1 and 65535');
    } else {
      port = parsed;
    }
  }

  const mongoUri = read(raw, 'MONGODB_URI');
  if (mongoUri === undefined) {
    fail('MONGODB_URI', 'is required');
  } else if (!MONGODB_URI_PATTERN.test(mongoUri)) {
    fail('MONGODB_URI', 'must be a mongodb:// or mongodb+srv:// connection string');
  }

  const jwtSecret = read(raw, 'JWT_SECRET');
  if (jwtSecret === undefined) {
    fail('JWT_SECRET', 'is required');
  } else if (jwtSecret.length < JWT_SECRET_MIN_LENGTH) {
    fail('JWT_SECRET', `must be at least ${JWT_SECRET_MIN_LENGTH} characters`);
  }

  let webOrigin: string | undefined;
  const webOriginRaw = read(raw, 'WEB_ORIGIN');
  if (webOriginRaw === undefined) {
    fail('WEB_ORIGIN', 'is required');
  } else {
    try {
      const url = new URL(webOriginRaw);
      const originOnly = url.origin === webOriginRaw.replace(/\/$/, '');
      if (!isHttpUrl(webOriginRaw) || !originOnly) {
        fail('WEB_ORIGIN', 'must be an http(s) origin without a path, e.g. http://localhost:3001');
      } else {
        webOrigin = url.origin;
      }
    } catch {
      fail('WEB_ORIGIN', 'must be a valid URL origin, e.g. http://localhost:3001');
    }
  }

  const resendKey = read(raw, 'RESEND_API_KEY');
  if (resendKey === undefined && isProduction) {
    // SEC-7: production must not fall back to logging OTPs to the console.
    fail('RESEND_API_KEY', 'is required when NODE_ENV=production');
  }

  const mailFrom = read(raw, 'MAIL_FROM');
  if (mailFrom === undefined) {
    fail('MAIL_FROM', 'is required');
  } else {
    const named = MAIL_FROM_NAMED_PATTERN.exec(mailFrom);
    const address = named ? named[1] : mailFrom;
    if (!EMAIL_PATTERN.test(address)) {
      fail('MAIL_FROM', 'must be an email address or "Name <email@example.com>"');
    }
  }

  const adminEmail = read(raw, 'ADMIN_EMAIL');
  if (adminEmail === undefined) {
    fail('ADMIN_EMAIL', 'is required');
  } else if (!EMAIL_PATTERN.test(adminEmail)) {
    fail('ADMIN_EMAIL', 'must be a valid email address');
  }

  const adminPassword = read(raw, 'ADMIN_PASSWORD');
  if (adminPassword === undefined) {
    fail('ADMIN_PASSWORD', 'is required');
  } else {
    const problems = passwordProblems(adminPassword);
    if (problems.length > 0) fail('ADMIN_PASSWORD', problems.join(', '));
  }

  const cryptoSourceUrl = read(raw, 'CRYPTO_SOURCE_URL');
  if (cryptoSourceUrl === undefined) {
    fail('CRYPTO_SOURCE_URL', 'is required');
  } else if (!isHttpUrl(cryptoSourceUrl)) {
    fail('CRYPTO_SOURCE_URL', 'must be an http(s) URL');
  }

  const metalsSourceUrl = read(raw, 'METALS_SOURCE_URL');
  if (metalsSourceUrl === undefined) {
    fail('METALS_SOURCE_URL', 'is required');
  } else if (!isHttpUrl(metalsSourceUrl)) {
    fail('METALS_SOURCE_URL', 'must be an http(s) URL');
  }

  // Display-only fallback (BUSINESS_RULES.md §5); it never enables trading.
  const fxFallbackRaw = read(raw, 'FX_FALLBACK_RATE');
  if (fxFallbackRaw !== undefined) {
    if (!/^\d+(\.\d+)?$/.test(fxFallbackRaw) || !(Number(fxFallbackRaw) > 0)) {
      fail('FX_FALLBACK_RATE', 'must be a positive number (Toman per USD)');
    }
  }

  let pollSeconds = DEFAULT_POLL_SECONDS;
  const pollRaw = read(raw, 'PRICE_POLL_SECONDS');
  if (pollRaw !== undefined) {
    const parsed = parseStrictInt(pollRaw);
    if (parsed === null || parsed < MIN_POLL_SECONDS || parsed > MAX_POLL_SECONDS) {
      fail('PRICE_POLL_SECONDS', `must be an integer between ${MIN_POLL_SECONDS} and ${MAX_POLL_SECONDS}`);
    } else {
      pollSeconds = parsed;
    }
  }

  let staleSeconds = pollSeconds * STALE_POLL_MULTIPLIER;
  const staleRaw = read(raw, 'PRICE_STALE_SECONDS');
  if (staleRaw !== undefined) {
    const parsed = parseStrictInt(staleRaw);
    if (parsed === null || parsed < 1) {
      fail('PRICE_STALE_SECONDS', 'must be a positive integer');
    } else {
      staleSeconds = parsed;
    }
  }

  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration:\n - ${errors.join('\n - ')}`);
  }

  return {
    NODE_ENV: nodeEnvRaw as NodeEnv,
    PORT: port,
    MONGODB_URI: mongoUri!,
    JWT_SECRET: jwtSecret!,
    WEB_ORIGIN: webOrigin!,
    RESEND_API_KEY: resendKey,
    MAIL_FROM: mailFrom!,
    ADMIN_EMAIL: adminEmail!,
    ADMIN_PASSWORD: adminPassword!,
    CRYPTO_SOURCE_URL: cryptoSourceUrl!,
    METALS_SOURCE_URL: metalsSourceUrl!,
    FX_FALLBACK_RATE: fxFallbackRaw,
    PRICE_POLL_SECONDS: pollSeconds,
    PRICE_STALE_SECONDS: staleSeconds,
  };
}

/** Values that must never appear in a log line (SEC-26). */
export function collectSecretValues(get: (key: string) => string | undefined): string[] {
  return ['JWT_SECRET', 'RESEND_API_KEY', 'ADMIN_PASSWORD', 'MONGODB_URI']
    .map((key) => get(key))
    .filter((value): value is string => typeof value === 'string' && value.length > 0);
}
