import { Controller, Get, HttpException, HttpStatus } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';

/**
 * Public liveness/readiness probe (API_SPECIFICATION.md): reports database reachability.
 * Returns 503 rather than 200 when MongoDB does not answer the ping.
 */
@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get()
  async check(): Promise<{ status: 'ok'; database: 'up' }> {
    try {
      if (this.connection.readyState !== 1 || !this.connection.db) {
        throw new Error('Database connection is not ready');
      }
      await this.connection.db.admin().ping();
      return { status: 'ok', database: 'up' };
    } catch {
      throw new HttpException(
        {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          code: 'SERVICE_UNAVAILABLE',
          message: 'Database is not reachable',
        },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }
}
