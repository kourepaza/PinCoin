import { type INestApplication, type Type } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import type { Connection } from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { configureApp } from '../src/app.setup.js';
import { StructuredLogger } from '../src/common/logging/structured-logger.js';

const TEST_ENV: Record<string, string> = {
  NODE_ENV: 'test',
  PORT: '3000',
  JWT_SECRET: 'e2e-test-jwt-secret-value-must-not-leak-0123456789',
  WEB_ORIGIN: 'http://localhost:3001',
  MAIL_FROM: 'PinCoin <no-reply@example.com>',
  ADMIN_EMAIL: 'admin@example.com',
  ADMIN_PASSWORD: 'E2eTestPassw0rd!',
  CRYPTO_SOURCE_URL: 'https://api.nobitex.ir',
  METALS_SOURCE_URL: 'https://api.gold-api.com',
};

describe('API skeleton (e2e)', () => {
  let mongo: MongoMemoryReplSet;
  let app: INestApplication;
  let connection: Connection;
  const loggedLines: string[] = [];
  const originalStdoutWrite = process.stdout.write.bind(process.stdout);

  beforeAll(async () => {
    mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    Object.assign(process.env, TEST_ENV, { MONGODB_URI: mongo.getUri('pincoin_test') });

    // Capture what the structured logger writes so SEC-26 can be asserted on real output.
    process.stdout.write = ((chunk: string | Uint8Array, ...rest: unknown[]) => {
      loggedLines.push(typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8'));
      return (originalStdoutWrite as (...args: unknown[]) => boolean)(chunk, ...rest);
    }) as typeof process.stdout.write;

    // AppModule evaluates ConfigModule.forRoot (and its startup validation) at import
    // time, so it is imported only after the test environment is in place.
    const { AppModule } = (await import('../src/app.module.js')) as { AppModule: Type<unknown> };
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ bufferLogs: true });
    app.useLogger(app.get(StructuredLogger));
    configureApp(app, app.get(ConfigService));
    await app.init();
    connection = app.get<Connection>(getConnectionToken());
  }, 120_000);

  afterAll(async () => {
    process.stdout.write = originalStdoutWrite;
    await app?.close();
    await mongo?.stop();
  });

  it('GET /health returns 200 with a request id when MongoDB answers', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body).toEqual({ status: 'ok', database: 'up' });
    expect(res.headers['x-request-id']).toMatch(/^[A-Za-z0-9_-]{8,128}$/);
  });

  it('echoes a well-formed incoming x-request-id', async () => {
    const res = await request(app.getHttpServer())
      .get('/health')
      .set('x-request-id', 'client-request-123')
      .expect(200);
    expect(res.headers['x-request-id']).toBe('client-request-123');
  });

  it('returns the single error shape for an unknown API route', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/does-not-exist').expect(404);
    expect(res.body).toMatchObject({ statusCode: 404, code: 'NOT_FOUND' });
    expect(typeof res.body.message).toBe('string');
    expect(res.body.details).toBeUndefined();
  });

  it('answers CORS with WEB_ORIGIN only, never the origin of the caller (SEC-19)', async () => {
    const ok = await request(app.getHttpServer())
      .get('/health')
      .set('Origin', TEST_ENV.WEB_ORIGIN);
    expect(ok.headers['access-control-allow-origin']).toBe(TEST_ENV.WEB_ORIGIN);
    expect(ok.headers['access-control-allow-credentials']).toBe('true');

    // A static origin is always sent; browsers at any other origin are refused because
    // the header does not match them.
    const other = await request(app.getHttpServer())
      .get('/health')
      .set('Origin', 'http://evil.example.com');
    expect(other.headers['access-control-allow-origin']).toBe(TEST_ENV.WEB_ORIGIN);
    expect(other.headers['access-control-allow-origin']).not.toBe('http://evil.example.com');
  });

  it('returns 503 SERVICE_UNAVAILABLE from /health when the database is down', async () => {
    await connection.close();
    const res = await request(app.getHttpServer()).get('/health').expect(503);
    expect(res.body).toEqual({
      statusCode: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Database is not reachable',
    });
  });

  it('never writes configured secrets to the logs (SEC-26)', () => {
    const all = loggedLines.join('');
    expect(all.length).toBeGreaterThan(0);
    expect(all).not.toContain(TEST_ENV.JWT_SECRET);
    expect(all).not.toContain(TEST_ENV.ADMIN_PASSWORD);
    expect(all).not.toContain(process.env.MONGODB_URI!);
  });
});
