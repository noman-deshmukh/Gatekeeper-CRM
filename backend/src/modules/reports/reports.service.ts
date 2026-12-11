import { Injectable } from '@nestjs/common';
import { RedisService } from '../../infra/redis/redis.service';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async getDashboardSummary(role?: string) {
    const cacheKey = `dashboard_summary:${role || 'SUPER_ADMIN'}`;
    const cached = await this.redis.getJson(cacheKey);
    if (cached) return cached;
    const [
      totalLeads,
      propertyLeads,
      loanLeads,
      convertedLeads,
      totalPartners,
      activePartners,
      pendingPartners,
      activeUsers,
      commissions,
      siteVisits,
      loanApplications,
      areasCount,
    ] = await Promise.all([
      this.prisma.lead.count(),
      this.prisma.lead.count({ where: { leadType: 'Property' } }),
      this.prisma.lead.count({ where: { leadType: 'Loan' } }),
      this.prisma.lead.count({ where: { status: { in: ['Converted', 'Closed'] } } }),
      this.prisma.partner.count(),
      this.prisma.partner.count({ where: { status: 'Active' } }),
      this.prisma.partner.count({ where: { status: 'Pending' } }),
      this.prisma.user.count({ where: { status: 'Active' } }),
      this.prisma.commission.findMany(),
      this.prisma.siteVisit.count(),
      this.prisma.loanApplication.findMany(),
      this.prisma.areaMaster.count({ where: { active: true } }),
    ]);

    const commissionPending = commissions
      .filter((c) => c.status === 'Pending' || c.status === 'Approved')
      .reduce((s, c) => s + c.amount, 0);
    const commissionPaid = commissions
      .filter((c) => c.status === 'Paid')
      .reduce((s, c) => s + c.amount, 0);
    const totalRevenue = commissions.reduce((s, c) => s + c.dealValue, 0);

    const result = {
      role: role || 'SUPER_ADMIN',
      kpis: {
        totalLeads,
        propertyLeads,
        loanLeads,
        convertedLeads,
        conversionRate: totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 100) : 0,
        totalPartners,
        activePartners,
        pendingPartners,
        activeUsers,
        areasCovered: areasCount,
        siteVisits,
        loanApplicationsCount: loanApplications.length,
        commissionPending,
        commissionPaid,
        totalRevenue,
      },
    };
    await this.redis.setJson(cacheKey, result, 15);
    return result;
  }

  async exportCsv(type: string) {
    const safeCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

    if (type === 'partners') {
      const rows = await this.prisma.partner.findMany({ orderBy: { createdAt: 'desc' } });
      const header = ['Partner Code', 'Name', 'Phone', 'Society', 'Score', 'Tier', 'Status'].join(',');
      const lines = rows.map((r) =>
        [r.partnerCode, r.name, r.phone, r.societyName, r.verificationScore, r.tier, r.status]
          .map(safeCell)
          .join(','),
      );
      return [header, ...lines].join('\n');
    }

    if (type === 'commissions') {
      const rows = await this.prisma.commission.findMany({ orderBy: { createdAt: 'desc' } });
      const header = ['ID', 'Partner', 'Deal', 'Type', 'Deal Value', 'Rate %', 'Amount', 'Status'].join(',');
      const lines = rows.map((r) =>
        [r.id, r.partnerName, r.dealName, r.dealType, r.dealValue, r.ratePercent, r.amount, r.status]
          .map(safeCell)
          .join(','),
      );
      return [header, ...lines].join('\n');
    }

    const rows = await this.prisma.lead.findMany({ orderBy: { createdAt: 'desc' } });
    const header = ['Lead Code', 'Type', 'Name', 'Phone', 'Source', 'Status', 'Society', 'Duplicate'].join(',');
    const lines = rows.map((r) =>
      [r.leadCode, r.leadType, r.name, r.phone, r.source, r.status, r.societyName, r.isDuplicate]
        .map(safeCell)
        .join(','),
    );
    return [header, ...lines].join('\n');
  }
}
