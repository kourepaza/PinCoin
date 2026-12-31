import { describe, expect, it } from 'vitest';
import { REDACTED, redact, redactString } from './redact.js';

describe('redact', () => {
  it('redacts values under sensitive keys at any depth', () => {
    const input = {
      email: 'user@example.com',
      password: 'Str0ngPass',
      nested: {
        accessToken: 'abc',
        refreshToken: 'def',
        otpCode: '123456',
        apiKey: 'k',
        code: 'idempotency-visible',
      },
      list: [{ authorization: 'Bearer x' }],
    };
    const out = redact(input) as Record<string, unknown>;
    expect(out.email).toBe('user@example.com');
    expect(out.password).toBe(REDACTED);
    expect(out.nested).toEqual({
      accessToken: REDACTED,
      refreshToken: REDACTED,
      otpCode: REDACTED,
      apiKey: REDACTED,
      code: 'idempotency-visible',
    });
    expect(out.list).toEqual([{ authorization: REDACTED }]);
  });

  it('redacts bearer tokens, JWTs, Resend keys and MongoDB credentials inside strings', () => {
    expect(redactString('Authorization: Bearer abc.def-123')).toBe(
      `Authorization: Bearer ${REDACTED}`,
    );
    expect(redactString('token eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig')).toBe(`token ${REDACTED}`);
    expect(redactString('key re_1234567890abcdef')).toBe(`key ${REDACTED}`);
    expect(redactString('mongodb://admin:hunter2@db.example.com:27017/pincoin')).toBe(
      `mongodb://${REDACTED}@db.example.com:27017/pincoin`,
    );
    expect(redactString('mongodb+srv://u:p@cluster.example.com/db')).toBe(
      `mongodb+srv://${REDACTED}@cluster.example.com/db`,
    );
  });

  it('redacts literal configured secrets wherever they appear', () => {
    const secret = 's3cr3t-jwt-value';
    expect(redactString(`failed with ${secret} in message`, [secret])).toBe(
      `failed with ${REDACTED} in message`,
    );
    expect(redact({ note: `x ${secret}`, other: secret }, [secret])).toEqual({
      note: `x ${REDACTED}`,
      other: REDACTED,
    });
  });

  it('redacts Error messages and stacks', () => {
    const error = new Error('bad password Str0ngPass');
    const out = redact(error, ['Str0ngPass']) as { name: string; message: string; stack: string };
    expect(out.name).toBe('Error');
    expect(out.message).toBe(`bad password ${REDACTED}`);
    expect(out.stack).not.toContain('Str0ngPass');
  });

  it('handles circular references, arrays and primitives safely', () => {
    const circular: Record<string, unknown> = { ok: true, count: 3, nothing: null };
    circular.self = circular;
    expect(redact(circular)).toEqual({ ok: true, count: 3, nothing: null, self: '[Circular]' });
    expect(redact([1, 'a', false])).toEqual([1, 'a', false]);
    expect(redact(42)).toBe(42);
    const date = new Date('2026-01-01T00:00:00.000Z');
    expect(redact(date)).toBe(date);
  });
});
