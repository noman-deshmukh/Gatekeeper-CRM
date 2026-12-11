import { Controller, Get, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard, Public } from './common/auth.guard';
import { InfraModule } from './infra/infra.module';
import { RedisService } from './infra/redis/redis.service';
import { SearchService } from './infra/search/search.service';
import { StorageService } from './infra/storage/storage.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { BotModule } from './modules/bot/bot.module';
import { CommissionsModule } from './modules/commissions/commissions.module';
import { LeadsModule } from './modules/leads/leads.module';
import { MastersModule } from './modules/masters/masters.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PartnersModule } from './modules/partners/partners.module';
import { ReportsModule } from './modules/reports/reports.module';
import { SettingsModule } from './modules/settings/settings.module';
import { UsersModule } from './modules/users/users.module';

@Controller()
export class RootController {
  @Public()
  @Get()
  info() {
    return {
      status: 'ok',
      service: 'Gatekeeper Network CRM API',
      version: 'v1',
      health: '/api/v1/health',
      endpoints: [
        'POST /api/v1/auth/login',
        'GET /api/v1/auth/me',
        'GET /api/v1/reports/dashboard',
        'GET /api/v1/users',
        'GET /api/v1/partners',
        'GET /api/v1/leads',
        'GET /api/v1/commissions',
        'GET /api/v1/masters/areas',
        'GET /api/v1/masters/societies',
        'GET /api/v1/bot/flows',
        'GET /api/v1/settings',
        'GET /api/v1/audit-logs',
      ],
    };
  }
}

@Controller('health')
export class HealthController {
  constructor(
    private readonly redis: RedisService,
    private readonly search: SearchService,
    private readonly storage: StorageService,
  ) {}

  @Public()
  @Get()
  check() {
    return {
      status: 'ok',
      service: 'gatekeeper-crm-backend',
      database: 'postgresql',
      redisConnected: this.redis.isConnected(),
      elasticsearchConnected: this.search.isConnected(),
      s3Connected: this.storage.isS3Ready(),
      timestamp: new Date().toISOString(),
    };
  }
}

@Module({
  imports: [
    PrismaModule,
    InfraModule,
    AuditModule,
    NotificationsModule,
    AuthModule,
    UsersModule,
    PartnersModule,
    LeadsModule,
    CommissionsModule,
    MastersModule,
    ReportsModule,
    BotModule,
    SettingsModule,
  ],
  controllers: [RootController, HealthController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
