import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { ERROR_CODES, type ApiError, type ErrorCode } from '@pincoin/shared';
import type { Request, Response } from 'express';
import { StructuredLogger } from '../logging/structured-logger.js';

const CODE_BY_STATUS: Record<number, ErrorCode> = {
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'INVALID_STATE',
  422: 'VALIDATION_ERROR',
  429: 'RATE_LIMITED',
  503: 'PRICE_UNAVAILABLE',
};

function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && (ERROR_CODES as readonly string[]).includes(value);
}

/**
 * Single error shape for every failure (API_SPECIFICATION.md):
 * `{ statusCode, code, message, details }`. Unexpected errors never leak a stack trace
 * or internal message to the client; details go to the redacted structured log.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: StructuredLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request & { id?: string }>();
    const res = ctx.getResponse<Response>();

    const { status, code, message, details } = this.describe(exception);
    const requestId = req.id;

    if (exception instanceof HttpException) {
      // Expected failures (including /health's 503) are warning-level, without a stack.
      if (status !== 404 || code !== 'NOT_FOUND') {
        this.logger.warn(`${req.method} ${req.path} -> ${status} ${code}: ${message}`, 'ExceptionFilter');
      }
    } else {
      const error = exception instanceof Error ? exception : undefined;
      this.logger.error(
        error ?? `Unhandled error: ${String(exception)}`,
        'ExceptionFilter',
      );
    }

    if (res.headersSent) return;

    const body: ApiError = {
      statusCode: status,
      code,
      message,
      ...(details && Object.keys(details).length > 0 ? { details } : {}),
    };
    res.status(status).json(body);
  }

  private describe(exception: unknown): {
    status: number;
    code: ErrorCode;
    message: string;
    details?: Record<string, unknown>;
  } {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();
      if (typeof response === 'string') {
        return {
          status,
          code: CODE_BY_STATUS[status] ?? (status >= 500 ? 'INTERNAL_ERROR' : 'VALIDATION_ERROR'),
          message: response,
        };
      }
      const record = (response ?? {}) as Record<string, unknown>;
      let message = 'Request failed';
      let details: Record<string, unknown> | undefined;
      if (Array.isArray(record.message)) {
        const messages = record.message.filter((m): m is string => typeof m === 'string');
        message = messages.join('; ') || message;
        details = { fields: messages };
      } else if (typeof record.message === 'string') {
        message = record.message;
      } else if (typeof record.error === 'string') {
        message = record.error;
      }
      const code = isErrorCode(record.code)
        ? record.code
        : (CODE_BY_STATUS[status] ?? (status >= 500 ? 'INTERNAL_ERROR' : 'VALIDATION_ERROR'));
      const extraDetails =
        record.details && typeof record.details === 'object' && !Array.isArray(record.details)
          ? (record.details as Record<string, unknown>)
          : undefined;
      return {
        status,
        code,
        message,
        details: { ...extraDetails, ...details },
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
    };
  }
}
