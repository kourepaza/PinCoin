import { BadRequestException, type ArgumentsHost, HttpException, HttpStatus, NotFoundException } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StructuredLogger } from '../logging/structured-logger.js';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

function makeHost() {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const headersSent = { value: false };
  const res = {
    get headersSent() {
      return headersSent.value;
    },
    status,
  };
  const req = { id: 'req-1', method: 'POST', path: '/api/v1/test' };
  const host = {
    switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }),
  } as unknown as ArgumentsHost;
  return { host, status, json, headersSent };
}

describe('AllExceptionsFilter', () => {
  afterEach(() => vi.restoreAllMocks());

  it('serialises an HttpException with its code and message', () => {
    const lines: string[] = [];
    const filter = new AllExceptionsFilter(new StructuredLogger({ write: (l) => lines.push(l) }));
    const { host, status, json } = makeHost();

    filter.catch(
      new HttpException(
        { statusCode: 409, code: 'INSUFFICIENT_BALANCE', message: 'Not enough Toman', details: { asset: 'IRT' } },
        HttpStatus.CONFLICT,
      ),
      host,
    );

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({
      statusCode: 409,
      code: 'INSUFFICIENT_BALANCE',
      message: 'Not enough Toman',
      details: { asset: 'IRT' },
    });
    const logged = JSON.parse(lines[0]);
    expect(logged).toMatchObject({ level: 'warn', context: 'ExceptionFilter' });
    expect(logged.message).toContain('INSUFFICIENT_BALANCE');
  });

  it('turns a validation pipe message array into a single message and details.fields', () => {
    const filter = new AllExceptionsFilter(new StructuredLogger({ write: () => undefined }));
    const { host, status, json } = makeHost();

    filter.catch(new BadRequestException(['email must be an email', 'password is too short']), host);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'email must be an email; password is too short',
      details: { fields: ['email must be an email', 'password is too short'] },
    });
  });

  it('maps a plain NotFoundException to NOT_FOUND', () => {
    const filter = new AllExceptionsFilter(new StructuredLogger({ write: () => undefined }));
    const { host, json } = makeHost();

    filter.catch(new NotFoundException('Resource not found'), host);

    expect(json).toHaveBeenCalledWith({
      statusCode: 404,
      code: 'NOT_FOUND',
      message: 'Resource not found',
    });
  });

  it('maps unknown status codes to VALIDATION_ERROR or INTERNAL_ERROR', () => {
    const filter = new AllExceptionsFilter(new StructuredLogger({ write: () => undefined }));
    const host1 = makeHost();
    filter.catch(new HttpException('teapot', 418), host1.host);
    expect(host1.json).toHaveBeenCalledWith({ statusCode: 418, code: 'VALIDATION_ERROR', message: 'teapot' });

    const host2 = makeHost();
    filter.catch(new HttpException('upstream failed', 502), host2.host);
    expect(host2.json).toHaveBeenCalledWith({
      statusCode: 502,
      code: 'INTERNAL_ERROR',
      message: 'upstream failed',
    });
  });

  it('logs a 5xx HttpException as a warning, not an unexpected error', () => {
    const lines: string[] = [];
    const filter = new AllExceptionsFilter(new StructuredLogger({ write: (l) => lines.push(l) }));
    const { host, status } = makeHost();

    filter.catch(
      new HttpException({ statusCode: 503, code: 'SERVICE_UNAVAILABLE', message: 'Down' }, 503),
      host,
    );

    expect(status).toHaveBeenCalledWith(503);
    expect(JSON.parse(lines[0])).toMatchObject({ level: 'warn', context: 'ExceptionFilter' });
    expect(JSON.parse(lines[0]).stack).toBeUndefined();
  });

  it('hides internal details of an unexpected error and logs it redacted', () => {
    const lines: string[] = [];
    const filter = new AllExceptionsFilter(
      new StructuredLogger({ secrets: ['hunter2-secret'], write: (l) => lines.push(l) }),
    );
    const { host, status, json } = makeHost();

    filter.catch(new Error('connect failed password=hunter2-secret'), host);

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
    });
    const logged = lines[0];
    expect(logged).not.toContain('hunter2-secret');
    expect(JSON.parse(logged)).toMatchObject({ level: 'error', context: 'ExceptionFilter' });
  });

  it('does not write a response when headers were already sent', () => {
    const filter = new AllExceptionsFilter(new StructuredLogger({ write: () => undefined }));
    const { host, status, json, headersSent } = makeHost();
    headersSent.value = true;

    filter.catch(new Error('late'), host);

    expect(status).not.toHaveBeenCalled();
    expect(json).not.toHaveBeenCalled();
  });

  it('falls back to generic text for an unexpected non-Error throw', () => {
    const filter = new AllExceptionsFilter(new StructuredLogger({ write: () => undefined }));
    const { host, json } = makeHost();

    filter.catch('weird', host);

    expect(json).toHaveBeenCalledWith({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
    });
  });
});
