import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async getConfig() {
    const record = await this.prisma.workspaceSetting.findUnique({ where: { key: 'crm_config' } });
    return record ? JSON.parse(record.valueJson) : {};
  }

  async updateConfig(payload: Record<string, any>, actor: any) {
    const existing = await this.getConfig();
    const merged = { ...existing, ...payload };

    await this.prisma.workspaceSetting.upsert({
      where: { key: 'crm_config' },
      update: { valueJson: JSON.stringify(merged) },
      create: { key: 'crm_config', valueJson: JSON.stringify(merged) },
    });

    await this.auditService.log({
      userId: actor?.sub,
      userEmail: actor?.email,
      role: actor?.role,
      action: 'Update',
      entity: 'WorkspaceSetting',
      entityId: 'crm_config',
      oldValue: existing,
      newValue: merged,
    });

    return merged;
  }
}
