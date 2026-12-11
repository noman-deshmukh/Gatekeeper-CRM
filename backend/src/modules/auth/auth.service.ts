import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

const ROLE_DEFAULT_ROUTES: Record<string, string> = {
  SUPER_ADMIN: 'dashboard.html',
  OPERATIONS_MANAGER: 'operations-dashboard.html',
  MARKETING_MANAGER: 'marketing-manager-dashboard.html',
  MARKETING_EXECUTIVE: 'marketing-executive-dashboard.html',
  TELECALLER_MANAGER: 'telecaller-dashboard.html',
  TELECALLER: 'telecaller-dashboard.html',
  PROPERTY_MANAGER: 'property-dashboard.html',
  PROPERTY_EXECUTIVE: 'property-dashboard.html',
  LOAN_MANAGER: 'loan-dashboard.html',
  LOAN_EXECUTIVE: 'loan-dashboard.html',
  ACCOUNTS: 'accounts-dashboard.html',
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly auditService: AuditService,
  ) {}

  async login(email: string, password: string, meta?: { ip?: string; userAgent?: string }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email: normalizedEmail } });

    if (!user || user.status === 'Suspended') {
      throw new UnauthorizedException('Invalid email or inactive account');
    }

    const matches = await bcrypt.compare(String(password || ''), user.passwordHash);
    if (!matches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastActiveAt: new Date(), status: 'Active' },
    });

    const payload = { sub: user.id, email: user.email, role: user.role, name: user.name };
    const accessToken = await this.jwtService.signAsync(payload);

    await this.auditService.log({
      userId: user.id,
      userEmail: user.email,
      role: user.role,
      action: 'Login',
      entity: 'User',
      entityId: user.id,
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    return {
      accessToken,
      redirectPage: ROLE_DEFAULT_ROUTES[user.role] || 'dashboard.html',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        assignedArea: user.assignedArea,
        language: user.language,
      },
    };
  }

  async getProfile(userId: number) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      department: user.department,
      assignedArea: user.assignedArea,
      language: user.language,
      status: user.status,
      redirectPage: ROLE_DEFAULT_ROUTES[user.role] || 'dashboard.html',
    };
  }
}
