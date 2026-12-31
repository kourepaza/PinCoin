import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { configureApp } from './app.setup.js';
import { StructuredLogger } from './common/logging/structured-logger.js';
import { collectSecretValues, validateEnv, type AppEnv } from './config/env.js';

async function bootstrap(): Promise<void> {
  // Validate before AppModule is loaded so a bad environment produces one clean line
  // instead of a stack trace from the framework's default logger.
  let env: AppEnv;
  try {
    env = validateEnv(process.env);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${JSON.stringify({ level: 'fatal', message: `Startup failed: ${message}` })}\n`);
    process.exit(1);
  }

  const logger = new StructuredLogger({
    secrets: collectSecretValues((key) => env[key as keyof AppEnv] as string | undefined),
  });
  const { AppModule } = await import('./app.module.js');
  const app = await NestFactory.create(AppModule, { bufferLogs: true, logger });
  app.useLogger(app.get(StructuredLogger));

  const config = app.get(ConfigService);
  configureApp(app, config);
  app.enableShutdownHooks();

  const port = config.getOrThrow<number>('PORT');
  await app.listen(port);
  logger.log(`API listening on port ${port}`, 'Bootstrap');
}

bootstrap().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`${JSON.stringify({ level: 'fatal', message: `Startup failed: ${message}` })}\n`);
  process.exit(1);
});
