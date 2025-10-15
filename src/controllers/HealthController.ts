import { Controller, Get, Middlewares, Route, Tags } from 'tsoa';

import { requestLogger } from '../middleware/exampleMiddleware';

@Route('health')
@Tags('Health')
export class HealthController extends Controller {
  @Get('/')
  @Middlewares(requestLogger)
  public async getHealth(): Promise<{ status: string }> {
    return { status: 'ok' };
  }
}
