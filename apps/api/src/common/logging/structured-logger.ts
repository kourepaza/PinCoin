import { LoggerService } from '@nestjs/common';
import { redact, redactString } from './redact.js';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

export interface StructuredLoggerOptions {
  /** Literal values from configuration (secrets) to scrub from every line. */
  secrets?: readonly string[];
  /** Test seam; defaults to stdout. */
  write?: (line: string) => void;
}

/**
 * JSON-lines logger for Nest and application code. Every entry is redacted before it
 * is written, including nested metadata and string values (SEC-26).
 */
export class StructuredLogger implements LoggerService {
  private readonly secrets: readonly string[];
  private readonly write: (line: string) => void;

  constructor(options: StructuredLoggerOptions = {}) {
    this.secrets = options.secrets ?? [];
    this.write = options.write ?? ((line) => process.stdout.write(line));
  }

  log(message: unknown, contextOrMeta?: unknown, meta?: Record<string, unknown>): void {
    this.emit('info', message, contextOrMeta, meta);
  }

  warn(message: unknown, contextOrMeta?: unknown, meta?: Record<string, unknown>): void {
    this.emit('warn', message, contextOrMeta, meta);
  }

  debug(message: unknown, contextOrMeta?: unknown, meta?: Record<string, unknown>): void {
    this.emit('debug', message, contextOrMeta, meta);
  }

  verbose(message: unknown, contextOrMeta?: unknown, meta?: Record<string, unknown>): void {
    this.emit('debug', message, contextOrMeta, meta);
  }

  fatal(message: unknown, contextOrMeta?: unknown, meta?: Record<string, unknown>): void {
    this.emit('fatal', message, contextOrMeta, meta);
  }

  /** Nest calls error(message, stack?, context?). */
  error(message: unknown, ...params: unknown[]): void {
    let stack: string | undefined;
    let context: string | undefined;
    if (params.length >= 2 && typeof params[params.length - 1] === 'string') {
      context = params[params.length - 1] as string;
      if (typeof params[0] === 'string') stack = params[0];
    } else if (params.length === 1) {
      // Nest calls error(error, context) for an Error instance, error(message, stack) otherwise.
      if (typeof params[0] === 'string' && !(message instanceof Error)) stack = params[0];
      else context = this.contextOf(params[0]);
    }
    const meta: Record<string, unknown> = stack ? { stack } : {};
    this.emit('error', message, context, meta);
  }

  emit(
    level: LogLevel,
    message: unknown,
    contextOrMeta?: unknown,
    meta?: Record<string, unknown>,
  ): void {
    let context: string | undefined;
    let extra: Record<string, unknown> = {};

    if (typeof contextOrMeta === 'string') {
      context = contextOrMeta;
    } else if (contextOrMeta && typeof contextOrMeta === 'object') {
      extra = { ...(contextOrMeta as Record<string, unknown>) };
    }
    if (meta) extra = { ...extra, ...meta };

    const errorLike =
      message instanceof Error
        ? { message: message.message, stack: extra.stack ?? message.stack }
        : { message: typeof message === 'string' ? message : message, stack: extra.stack };
    delete extra.stack;

    const entry: Record<string, unknown> = {
      timestamp: new Date().toISOString(),
      level,
      ...(context ? { context } : {}),
      message: errorLike.message instanceof Error ? errorLike.message.message : errorLike.message,
      ...(errorLike.stack ? { stack: errorLike.stack } : {}),
      ...extra,
    };

    const sanitized = redact(entry, this.secrets);
    this.write(`${JSON.stringify(sanitized)}\n`);
  }

  private contextOf(value: unknown): string | undefined {
    return typeof value === 'string' ? value : undefined;
  }
}

/** Re-exported for callers that only need to scrub a single string. */
export { redactString };
