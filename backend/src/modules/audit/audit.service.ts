import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export interface AuditEntryInput {
  userId?: number;
  userEmail?: string;
  role?: string;
  action: 'Create' | 'Update' | 'Delete' | 'Approve' | 'Reject' | 'Login';
  entity: string;
  entityId?: string | number;
  oldValue?: unknown;
  newValue?: unknown;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(entry: AuditEntryInput) {
    return this.prisma.auditLog.create({
      data: {
        userId: entry.userId,
        userEmail: entry.userEmail,
        role: entry.role,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId !== undefined ? String(entry.entityId) : undefined,
        oldValueJson: entry.oldValue !== undefined ? JSON.stringify(entry.oldValue) : undefined,
        newValueJson: entry.newValue !== undefined ? JSON.stringify(entry.newValue) : undefined,
        ipAddress: entry.ipAddress,
        userAgent: entry.userAgent,
      },
    });
  }

  async findRecent(limit = 50, entity?: string) {
    return this.prisma.auditLog.findMany({
      where: entity ? { entity } : undefined,
      orderBy: { createdAt: 'desc' },
      take: Math.min(Math.max(Number(limit) || 50, 1), 200),
    });
  }
}
