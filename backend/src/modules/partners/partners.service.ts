import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';

export function computeVerificationScore(flags: {
  mobileOtpVerified?: boolean;
  whatsappVerified?: boolean;
  securityIdUploaded?: boolean;
  selfieUploaded?: boolean;
  societyVerified?: boolean;
  experienceVerified?: boolean;
}) {
  let score = 0;
  if (flags.mobileOtpVerified) score += 20;
  if (flags.whatsappVerified) score += 10;
  if (flags.securityIdUploaded) score += 20;
  if (flags.selfieUploaded) score += 10;
  if (flags.societyVerified) score += 30;
  if (flags.experienceVerified) score += 10;

  let tier = 'Bronze';
  if (score >= 81) tier = 'Platinum';
  else if (score >= 61) tier = 'Gold';
  else if (score >= 41) tier = 'Silver';

  return { score, tier };
}

@Injectable()
export class PartnersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async findAll(filters: { status?: string; tier?: string; search?: string }) {
    return this.prisma.partner.findMany({
      where: {
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.tier ? { tier: filters.tier } : {}),
        ...(filters.search
          ? {
              OR: [
                { name: { contains: filters.search } },
                { phone: { contains: filters.search } },
                { partnerCode: { contains: filters.search } },
                { societyName: { contains: filters.search } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const partner = await this.prisma.partner.findUnique({
      where: { id },
      include: { commissions: true, payouts: true, leads: { take: 10, orderBy: { createdAt: 'desc' } } },
    });
    if (!partner) throw new NotFoundException('Partner not found');
    return partner;
  }

  async create(dto: any, actor: any) {
    const phone = String(dto.phone || '').trim();
    const existing = await this.prisma.partner.findUnique({ where: { phone } });
    if (existing) throw new ConflictException('Partner with this phone already exists');

    const { score, tier } = computeVerificationScore(dto);
    const randomNum = 10000 + Math.floor(Math.random() * 89999);
    const partnerCode = dto.partnerCode || `GP-${randomNum}`;

    const partner = await this.prisma.partner.create({
      data: {
        partnerCode,
        name: dto.name,
        email: dto.email,
        phone,
        company: dto.company || dto.societyName,
        societyId: dto.societyId ? Number(dto.societyId) : undefined,
        societyName: dto.societyName,
        buildingWing: dto.buildingWing,
        experienceYears: Number(dto.experienceYears || 1),
        language: dto.language || 'hi',
        mobileOtpVerified: Boolean(dto.mobileOtpVerified),
        whatsappVerified: Boolean(dto.whatsappVerified),
        securityIdUploaded: Boolean(dto.securityIdUploaded || dto.securityIdKey),
        securityIdKey: dto.securityIdKey,
        selfieUploaded: Boolean(dto.selfieUploaded || dto.selfieKey),
        selfieKey: dto.selfieKey,
        societyVerified: Boolean(dto.societyVerified),
        experienceVerified: Boolean(dto.experienceVerified),
        verificationScore: score,
        tier,
        status: dto.status || (score >= 70 ? 'Active' : 'Pending'),
        registeredByUserId: actor?.sub,
      },
    });

    await this.auditService.log({
      userId: actor?.sub,
      userEmail: actor?.email,
      role: actor?.role,
      action: 'Create',
      entity: 'Partner',
      entityId: partner.id,
      newValue: partner,
    });

    await this.notifications.create({
      title: 'New Watchman Registered',
      message: `${partner.name} (${partner.partnerCode}) submitted for verification (${score}/100 pts).`,
      eventType: 'PARTNER_REGISTERED',
    });

    return partner;
  }

  async updateVerification(id: number, dto: any, actor: any) {
    const existing = await this.prisma.partner.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Partner not found');

    const mergedFlags = {
      mobileOtpVerified: dto.mobileOtpVerified ?? existing.mobileOtpVerified,
      whatsappVerified: dto.whatsappVerified ?? existing.whatsappVerified,
      securityIdUploaded: Boolean(dto.securityIdKey) || (dto.securityIdUploaded ?? existing.securityIdUploaded),
      selfieUploaded: Boolean(dto.selfieKey) || (dto.selfieUploaded ?? existing.selfieUploaded),
      societyVerified: dto.societyVerified ?? existing.societyVerified,
      experienceVerified: dto.experienceVerified ?? existing.experienceVerified,
    };

    const { score, tier } = computeVerificationScore(mergedFlags);
    const updated = await this.prisma.partner.update({
      where: { id },
      data: {
        ...mergedFlags,
        securityIdKey: dto.securityIdKey ?? existing.securityIdKey,
        selfieKey: dto.selfieKey ?? existing.selfieKey,
        name: dto.name ?? existing.name,
        email: dto.email ?? existing.email,
        company: dto.company ?? existing.company,
        societyName: dto.societyName ?? existing.societyName,
        buildingWing: dto.buildingWing ?? existing.buildingWing,
        language: dto.language ?? existing.language,
        verificationScore: score,
        tier,
        status: dto.status ?? existing.status,
      },
    });

    await this.auditService.log({
      userId: actor?.sub,
      userEmail: actor?.email,
      role: actor?.role,
      action: dto.status === 'Active' && existing.status !== 'Active' ? 'Approve' : 'Update',
      entity: 'Partner',
      entityId: id,
      oldValue: existing,
      newValue: updated,
    });

    return updated;
  }

  async getWallet(id: number) {
    const partner = await this.prisma.partner.findUnique({
      where: { id },
      include: { commissions: true, payouts: true },
    });
    if (!partner) throw new NotFoundException('Partner not found');

    const paid = partner.commissions.filter((c) => c.status === 'Paid').reduce((s, c) => s + c.amount, 0);
    const approved = partner.commissions.filter((c) => c.status === 'Approved').reduce((s, c) => s + c.amount, 0);
    const pending = partner.commissions.filter((c) => c.status === 'Pending').reduce((s, c) => s + c.amount, 0);

    return {
      partnerId: partner.id,
      partnerCode: partner.partnerCode,
      partnerName: partner.name,
      tier: partner.tier,
      totalEarned: paid + approved + pending,
      paid,
      pending: approved,
      underVerification: pending,
      payouts: partner.payouts,
    };
  }

  async remove(id: number, actor: any) {
    const existing = await this.prisma.partner.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Partner not found');
    await this.prisma.partner.delete({ where: { id } });

    await this.auditService.log({
      userId: actor?.sub,
      userEmail: actor?.email,
      role: actor?.role,
      action: 'Delete',
      entity: 'Partner',
      entityId: id,
      oldValue: existing,
    });

    return { deleted: true, id };
  }
}
