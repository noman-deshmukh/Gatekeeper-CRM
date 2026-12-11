import { Injectable, NotFoundException } from '@nestjs/common';
import { SearchService } from '../../infra/search/search.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class LeadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly notifications: NotificationsService,
    private readonly search: SearchService,
  ) {}

  async findAll(filters: {
    status?: string;
    source?: string;
    leadType?: string;
    assignedTelecallerId?: number;
    assignedExecutiveId?: number;
    search?: string;
  }) {
    return this.prisma.lead.findMany({
      where: {
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.source ? { source: filters.source } : {}),
        ...(filters.leadType ? { leadType: filters.leadType } : {}),
        ...(filters.assignedTelecallerId ? { assignedTelecallerId: filters.assignedTelecallerId } : {}),
        ...(filters.assignedExecutiveId ? { assignedExecutiveId: filters.assignedExecutiveId } : {}),
        ...(filters.search
          ? {
              OR: [
                { name: { contains: filters.search } },
                { phone: { contains: filters.search } },
                { email: { contains: filters.search } },
                { leadCode: { contains: filters.search } },
              ],
            }
          : {}),
      },
      include: {
        partner: { select: { id: true, name: true, partnerCode: true } },
        assignedTelecaller: { select: { id: true, name: true } },
        assignedExecutive: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const lead = await this.prisma.lead.findUnique({
      where: { id },
      include: {
        activities: { orderBy: { createdAt: 'desc' } },
        siteVisits: { orderBy: { scheduledAt: 'desc' } },
        loanApplications: true,
        partner: true,
      },
    });
    if (!lead) throw new NotFoundException('Lead not found');
    return lead;
  }

  private async detectDuplicate(phone: string, societyName?: string, flatWing?: string) {
    const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
    if (cleanPhone.length >= 10) {
      const allLeads = await this.prisma.lead.findMany({
        select: { id: true, phone: true, societyName: true, flatWing: true },
      });
      const phoneMatch = allLeads.find((l) => l.phone.replace(/\D/g, '').endsWith(cleanPhone));
      if (phoneMatch) return phoneMatch.id;

      if (societyName && flatWing) {
        const flatMatch = allLeads.find(
          (l) =>
            l.societyName?.toLowerCase() === societyName.toLowerCase() &&
            l.flatWing?.toLowerCase() === flatWing.toLowerCase(),
        );
        if (flatMatch) return flatMatch.id;
      }
    }
    return null;
  }

  private async pickNextTelecallerId(): Promise<number | undefined> {
    const telecallers = await this.prisma.user.findMany({
      where: { role: 'TELECALLER', status: 'Active' },
      include: { _count: { select: { telecallerLeads: true } } },
    });
    if (telecallers.length === 0) return undefined;
    telecallers.sort((a, b) => a._count.telecallerLeads - b._count.telecallerLeads);
    return telecallers[0].id;
  }

  private async pickExecutiveId(leadType: string): Promise<number | undefined> {
    const targetRole = leadType === 'Loan' ? 'LOAN_EXECUTIVE' : 'PROPERTY_EXECUTIVE';
    const execs = await this.prisma.user.findMany({
      where: { role: targetRole, status: 'Active' },
      include: { _count: { select: { executiveLeads: true } } },
    });
    if (execs.length === 0) return undefined;
    execs.sort((a, b) => a._count.executiveLeads - b._count.executiveLeads);
    return execs[0].id;
  }

  async create(dto: any, actor: any) {
    const leadType = dto.leadType === 'Loan' ? 'Loan' : 'Property';
    const prefix = leadType === 'Loan' ? 'GNL-L' : 'GNL-P';
    const leadCode = dto.leadCode || `${prefix}-${10000 + Math.floor(Math.random() * 89999)}`;

    const duplicateOfLeadId = await this.detectDuplicate(dto.phone, dto.societyName, dto.flatWing);
    const assignedTelecallerId = dto.assignedTelecallerId
      ? Number(dto.assignedTelecallerId)
      : await this.pickNextTelecallerId();
    const assignedExecutiveId = dto.assignedExecutiveId
      ? Number(dto.assignedExecutiveId)
      : undefined;

    const lead = await this.prisma.lead.create({
      data: {
        leadCode,
        leadType,
        name: dto.name,
        email: dto.email,
        phone: dto.phone,
        company: dto.company,
        source: dto.source || 'Website',
        status: duplicateOfLeadId ? 'Duplicate' : dto.status || 'New',
        propertyType: dto.propertyType,
        requirement: dto.requirement,
        budgetOrRent: dto.budgetOrRent,
        loanType: dto.loanType,
        loanAmount: dto.loanAmount ? Number(dto.loanAmount) : undefined,
        societyId: dto.societyId ? Number(dto.societyId) : undefined,
        societyName: dto.societyName,
        flatWing: dto.flatWing,
        notes: dto.notes,
        followUpDate: dto.followUpDate ? new Date(dto.followUpDate) : undefined,
        isDuplicate: Boolean(duplicateOfLeadId),
        duplicateOfLeadId: duplicateOfLeadId ?? undefined,
        partnerId: dto.partnerId ? Number(dto.partnerId) : undefined,
        assignedTelecallerId,
        assignedExecutiveId,
      },
    });

    await this.prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        actorName: actor?.name || 'System',
        action: duplicateOfLeadId ? 'Flagged Possible Duplicate' : 'Lead Created',
        toStatus: lead.status,
        notes: duplicateOfLeadId
          ? `Matched existing lead #${duplicateOfLeadId}`
          : `Created from ${lead.source}`,
      },
    });

    await this.auditService.log({
      userId: actor?.sub,
      userEmail: actor?.email,
      role: actor?.role,
      action: 'Create',
      entity: 'Lead',
      entityId: lead.id,
      newValue: lead,
    });

    if (assignedTelecallerId) {
      await this.notifications.create({
        userId: assignedTelecallerId,
        title: 'New Lead Assigned',
        message: `${lead.leadCode} (${lead.name}) assigned for telecalling.`,
        eventType: 'LEAD_SUBMITTED',
      });
    }

    await this.search.indexDocument('leads', lead.id, {
      leadCode: lead.leadCode,
      name: lead.name,
      phone: lead.phone,
      email: lead.email,
      societyName: lead.societyName,
      status: lead.status,
    });

    return lead;
  }

  async update(id: number, dto: any, actor: any) {
    const existing = await this.prisma.lead.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Lead not found');

    let assignedExecutiveId = dto.assignedExecutiveId !== undefined
      ? Number(dto.assignedExecutiveId)
      : existing.assignedExecutiveId;

    // Auto-assign Property/Loan Executive when lead is Qualified (BRD Section 8.4.2)
    if (dto.status === 'Qualified' && !assignedExecutiveId) {
      assignedExecutiveId = await this.pickExecutiveId(existing.leadType);
    }

    const updated = await this.prisma.lead.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        email: dto.email ?? existing.email,
        phone: dto.phone ?? existing.phone,
        source: dto.source ?? existing.source,
        status: dto.status ?? existing.status,
        notes: dto.notes ?? existing.notes,
        assignedTelecallerId: dto.assignedTelecallerId ?? existing.assignedTelecallerId,
        assignedExecutiveId,
        followUpDate: dto.followUpDate ? new Date(dto.followUpDate) : existing.followUpDate,
      },
    });

    if (dto.status && dto.status !== existing.status) {
      await this.prisma.leadActivity.create({
        data: {
          leadId: id,
          actorName: actor?.name || 'CRM User',
          action: 'Status Updated',
          fromStatus: existing.status,
          toStatus: dto.status,
          notes: dto.notes,
        },
      });
    }

    await this.auditService.log({
      userId: actor?.sub,
      userEmail: actor?.email,
      role: actor?.role,
      action: 'Update',
      entity: 'Lead',
      entityId: id,
      oldValue: existing,
      newValue: updated,
    });

    return updated;
  }

  async scheduleSiteVisit(leadId: number, dto: any, actor: any) {
    const lead = await this.prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) throw new NotFoundException('Lead not found');

    const visit = await this.prisma.siteVisit.create({
      data: {
        leadId,
        executiveId: actor?.sub || lead.assignedExecutiveId,
        scheduledAt: new Date(dto.scheduledAt || Date.now() + 86400000),
        status: dto.status || 'Scheduled',
        photosCount: Number(dto.photosCount || (Array.isArray(dto.photos) ? dto.photos.length : 0)),
        photosJson: dto.photos ? JSON.stringify(dto.photos) : undefined,
        feedback: dto.feedback,
        dealValue: dto.dealValue ? Number(dto.dealValue) : undefined,
      },
    });

    await this.prisma.lead.update({
      where: { id: leadId },
      data: { status: 'Visit Scheduled' },
    });

    await this.prisma.leadActivity.create({
      data: {
        leadId,
        actorName: actor?.name || 'Property Executive',
        action: 'Site Visit Scheduled',
        fromStatus: lead.status,
        toStatus: 'Visit Scheduled',
        notes: dto.feedback,
      },
    });

    return visit;
  }

  async upsertLoanApplication(leadId: number, dto: any, actor: any) {
    const lead = await this.prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) throw new NotFoundException('Lead not found');

    const existing = await this.prisma.loanApplication.findFirst({ where: { leadId } });
    if (existing) {
      return this.prisma.loanApplication.update({
        where: { id: existing.id },
        data: {
          bankName: dto.bankName ?? existing.bankName,
          loanType: dto.loanType ?? existing.loanType,
          amountRequested: dto.amountRequested !== undefined ? Number(dto.amountRequested) : existing.amountRequested,
          amountSanctioned: dto.amountSanctioned !== undefined ? Number(dto.amountSanctioned) : existing.amountSanctioned,
          idProofStatus: dto.idProofStatus ?? existing.idProofStatus,
          addressProofStatus: dto.addressProofStatus ?? existing.addressProofStatus,
          incomeProofStatus: dto.incomeProofStatus ?? existing.incomeProofStatus,
          propertyDocsStatus: dto.propertyDocsStatus ?? existing.propertyDocsStatus,
          docsJson: dto.docs ? JSON.stringify(dto.docs) : existing.docsJson,
          stage: dto.stage ?? existing.stage,
        },
      });
    }

    return this.prisma.loanApplication.create({
      data: {
        leadId,
        executiveId: actor?.sub || lead.assignedExecutiveId,
        bankName: dto.bankName || 'HDFC Bank',
        loanType: dto.loanType || lead.loanType || 'Home Loan',
        amountRequested: Number(dto.amountRequested || lead.loanAmount || 0),
        docsJson: dto.docs ? JSON.stringify(dto.docs) : undefined,
        stage: dto.stage || 'Applications',
      },
    });
  }

  async remove(id: number, actor: any) {
    const existing = await this.prisma.lead.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Lead not found');
    await this.prisma.lead.delete({ where: { id } });

    await this.auditService.log({
      userId: actor?.sub,
      userEmail: actor?.email,
      role: actor?.role,
      action: 'Delete',
      entity: 'Lead',
      entityId: id,
      oldValue: existing,
    });

    return { deleted: true, id };
  }
}
