import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '../../common/auth.guard';
import { AuditService } from './audit.service';

@Controller('audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  findAll(@Query('limit') limit?: string, @Query('entity') entity?: string) {
    return this.auditService.findRecent(Number(limit) || 50, entity);
  }
}
