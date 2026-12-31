import { RequestMethod, ValidationPipe, type INestApplication } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';

/**
 * Shared HTTP setup for the running API and integration tests, so tests exercise the
 * same prefix, validation and CORS behaviour as production.
 */
export function configureApp(app: INestApplication, config: ConfigService): void {
  app.use(cookieParser());
  // T-06: browsers reach the API through the web app's /api proxy, so this is one origin.
  app.enableCors({
    origin: config.getOrThrow<string>('WEB_ORIGIN'),
    credentials: true,
  });
  // API_SPECIFICATION.md: everything is under /api/v1 except the health probe.
  app.setGlobalPrefix('api/v1', {
    exclude: [{ path: 'health', method: RequestMethod.GET }],
  });
  // SEC-17: reject unknown body fields, strip nothing silently.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
