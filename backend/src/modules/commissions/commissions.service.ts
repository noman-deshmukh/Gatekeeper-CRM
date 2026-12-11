import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';

const DEFAULT_RATES: Record<string, number> = {
  'Property Sale': 1,
  'Property Rental': 50,
  'Home Loan': 0.5,
};

@Injectable()
export class CommissionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async findAll(filters: { status?: string; partnerName?: string; search?: string }) {
    return this.prisma.commission.findMany({
      where: {
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.partnerName ? { partnerName: { contains: filters.partnerName } } : {}),
        ...(filters.search
          ? {
              OR: [
                { partnerName: { contains: filters.search } },
                { dealName: { contains: filters.search } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(dto: any, actor: any) {
    const dealType = dto.dealType || 'Property Sale';
    const dealValue = Number(dto.dealValue || 0);
    const ratePercent = dto.ratePercent !== undefined ? Number(dto.ratePercent) : DEFAULT_RATES[dealType] ?? 1;
    const amount = dto.amount !== undefined ? Number(dto.amount) : Math.round((dealValue * ratePercent) / 100);

    const commission = await this.prisma.commission.create({
      data: {
        leadId: dto.leadId ? Number(dto.leadId) : undefined,
        partnerId: dto.partnerId ? Number(dto.partnerId) : undefined,
        partnerName: dto.partnerName,
        dealName: dto.dealName,
        dealType,
        dealValue,
        ratePercent,
        amount,
        status: dto.status || 'Pending',
      },
    });

    await this.auditService.log({
      userId: actor?.sub,
      userEmail: actor?.email,
      role: actor?.role,
      action: 'Create',
      entity: 'Commission',
      entityId: commission.id,
      newValue: commission,
    });

    await this.notifications.create({
      title: 'Commission Pending Approval',
      message: `₹${amount.toLocaleString('en-IN')} commission generated for ${commission.partnerName}.`,
      eventType: 'COMMISSION_PENDING',
    });

    return commission;
  }

  async updateStatus(id: number, status: string, actor: any) {
    const existing = await this.prisma.commission.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Commission not found');

    const updated = await this.prisma.commission.update({
      where: { id },
      data: { status },
    });

    await this.auditService.log({
      userId: actor?.sub,
      userEmail: actor?.email,
      role: actor?.role,
      action: status === 'Approved' ? 'Approve' : status === 'Rejected' ? 'Reject' : 'Update',
      entity: 'Commission',
      entityId: id,
      oldValue: { status: existing.status },
      newValue: { status },
    });

    return updated;
  }

  async listPayouts() {
    return this.prisma.payout.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async createPayout(dto: any, actor: any) {
    const commissionIds: number[] = Array.isArray(dto.commissionIds) ? dto.commissionIds.map(Number) : [];
    const payoutCode = `PAY-${new Date().getFullYear()}-${100 + Math.floor(Math.random() * 899)}`;

    const payout = await this.prisma.payout.create({
      data: {
        payoutCode,
        partnerId: dto.partnerId ? Number(dto.partnerId) : undefined,
        partnerName: dto.partnerName,
        amount: Number(dto.amount),
        mode: dto.mode || 'UPI',
        transactionRef: dto.transactionRef || `TXN${Date.now()}`,
        status: 'Paid',
        paidAt: new Date(),
      },
    });

    if (commissionIds.length > 0) {
      await this.prisma.commission.updateMany({
        where: { id: { in: commissionIds } },
        data: { status: 'Paid', payoutId: payout.id },
      });
    }

    await this.auditService.log({
      userId: actor?.sub,
      userEmail: actor?.email,
      role: actor?.role,
      action: 'Approve',
      entity: 'Payout',
      entityId: payout.id,
      newValue: payout,
    });

    return payout;
  }
}
