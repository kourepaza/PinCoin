import { describe, expect, it } from 'vitest';
import { REDACTED } from './redact.js';
import { StructuredLogger } from './structured-logger.js';

function makeLogger(secrets: string[] = []) {
  const lines: string[] = [];
  const logger = new StructuredLogger({ secrets, write: (line) => lines.push(line) });
  const entries = () => lines.map((line) => JSON.parse(line) as Record<string, unknown>);
  return { logger, lines, entries };
}

describe('StructuredLogger', () => {
  it('writes one JSON line with timestamp, level, context and message', () => {
    const { logger, lines, entries } = makeLogger();
    logger.log('hello', 'Bootstrap');
    expect(lines).toHaveLength(1);
    expect(lines[0].endsWith('\n')).toBe(true);
    const entry = entries()[0];
    expect(entry.level).toBe('info');
    expect(entry.context).toBe('Bootstrap');
    expect(entry.message).toBe('hello');
    expect(Date.parse(entry.timestamp as string)).not.toBeNaN();
  });

  it('accepts a metadata object in place of the context', () => {
    const { logger, entries } = makeLogger();
    logger.warn('slow', { requestId: 'r1', durationMs: 120 });
    expect(entries()[0]).toMatchObject({
      level: 'warn',
      message: 'slow',
      requestId: 'r1',
      durationMs: 120,
    });
  });

  it('maps debug/verbose/fatal to the right levels', () => {
    const { logger, entries } = makeLogger();
    logger.debug('d', 'C');
    logger.verbose('v', 'C');
    logger.fatal('f', 'C');
    expect(entries().map((e) => e.level)).toEqual(['debug', 'debug', 'fatal']);
  });

  it('logs errors with stack and context, as Nest passes them', () => {
    const { logger, entries } = makeLogger();
    logger.error('boom', 'Error: boom\n    at x', 'ExceptionFilter');
    expect(entries()[0]).toMatchObject({
      level: 'error',
      context: 'ExceptionFilter',
      message: 'boom',
      stack: 'Error: boom\n    at x',
    });

    logger.error(new Error('exploded'), 'Context');
    expect(entries()[1]).toMatchObject({ level: 'error', message: 'exploded', context: 'Context' });
  });

  it('redacts secrets in the message, metadata and stack (SEC-26)', () => {
    const secret = 'super-secret-jwt-value-123';
    const { logger, lines } = makeLogger([secret]);
    logger.error(
      `failed with ${secret}`,
      `Error: ${secret}\n at login`,
      'Auth',
    );
    logger.log('request', 'HTTP', {
      requestId: 'r1',
      headers: { cookie: 'refresh=abc', authorization: 'Bearer xyz' },
      password: 'Str0ngPass',
      note: secret,
    });
    const joined = lines.join('');
    expect(joined).not.toContain(secret);
    expect(joined).not.toContain('Str0ngPass');
    expect(joined).not.toContain('refresh=abc');
    expect(joined).not.toContain('Bearer xyz');
    expect(joined).toContain(REDACTED);
  });

  it('serialises non-string, non-Error messages without throwing', () => {
    const { logger, entries } = makeLogger();
    logger.log(123, 'C');
    logger.log({ event: 'tick' }, 'C');
    expect(entries()[0].message).toBe(123);
    expect(entries()[1].message).toEqual({ event: 'tick' });
  });
});
