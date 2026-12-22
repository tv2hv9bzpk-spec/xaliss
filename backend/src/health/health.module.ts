import { Controller, Get, Module } from '@nestjs/common';

@Controller('health')
class HealthController {
  @Get()
  check() {
    return { status: 'ok', service: 'xaliss-api', version: '1.0.0', timestamp: new Date().toISOString() };
  }
}
@Module({ controllers: [HealthController] })
export class HealthModule {}
