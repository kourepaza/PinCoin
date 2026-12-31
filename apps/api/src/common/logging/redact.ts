/**
 * Log redaction (SEC-26). Every value written by StructuredLogger passes through here,
 * so passwords, tokens, OTPs, API keys and configured secrets cannot reach the logs.
 */

export const REDACTED = '[REDACTED]';

const SENSITIVE_KEY_PATTERN =
  /pass(word|wd)?|secret|token|otp|authorization|cookie|api[-_]?key|apikey/i;

const VALUE_PATTERNS: RegExp[] = [
  // Authorization header values
  /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi,
  // JWT-shaped strings (header.payload.signature)
  /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*/g,
  // Resend API keys
  /\bre_[A-Za-z0-9_]{8,}/g,
  // Credentials embedded in a MongoDB connection string
  /(mongodb(?:\+srv)?:\/\/)([^@\s/]+)@/gi,
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function redactString(value: string, secrets: readonly string[] = []): string {
  let result = value;
  for (const secret of secrets) {
    if (secret.length >= 4) {
      result = result.replace(new RegExp(escapeRegExp(secret), 'g'), REDACTED);
    }
  }
  result = result.replace(VALUE_PATTERNS[0], `$1 ${REDACTED}`);
  result = result.replace(VALUE_PATTERNS[1], REDACTED);
  result = result.replace(VALUE_PATTERNS[2], REDACTED);
  result = result.replace(VALUE_PATTERNS[3], `$1${REDACTED}@`);
  return result;
}

export function redact(value: unknown, secrets: readonly string[] = []): unknown {
  return redactInner(value, secrets, new WeakSet<object>());
}

function redactInner(value: unknown, secrets: readonly string[], seen: WeakSet<object>): unknown {
  if (typeof value === 'string') return redactString(value, secrets);
  if (value === null || value === undefined) return value;
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    return value;
  }
  if (value instanceof Date) return value;
  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactString(value.message, secrets),
      stack: value.stack ? redactString(value.stack, secrets) : undefined,
    };
  }
  if (typeof value !== 'object') return String(value);
  if (seen.has(value)) return '[Circular]';
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => redactInner(item, secrets, seen));
  }
  const result: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    result[key] = SENSITIVE_KEY_PATTERN.test(key)
      ? REDACTED
      : redactInner(child, secrets, seen);
  }
  return result;
}
