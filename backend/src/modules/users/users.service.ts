import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private sanitize(user: any) {
    const { passwordHash, ...safe } = user;
    return safe;
  }

  async findAll(filters: { role?: string; status?: string; search?: string }) {
    const users = await this.prisma.user.findMany({
      where: {
        ...(filters.role ? { role: filters.role } : {}),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.search
          ? {
              OR: [
                { name: { contains: filters.search } },
                { email: { contains: filters.search } },
                { department: { contains: filters.search } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
    return users.map((u) => this.sanitize(u));
  }

  async create(dto: any, actor: any) {
    const email = String(dto.email).trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictException('User with this email already exists');

    const passwordHash = await bcrypt.hash(dto.password || 'gatekeeper123', 10);
    const created = await this.prisma.user.create({
      data: {
        name: dto.name,
        email,
        phone: dto.phone,
        passwordHash,
        role: dto.role || 'TELECALLER',
        department: dto.department || 'Operations',
        assignedArea: dto.assignedArea,
        language: dto.language || 'en',
        status: dto.status || 'Invited',
        avatarClass: dto.avatarClass || 'avatar-sky',
      },
    });

    await this.auditService.log({
      userId: actor?.sub,
      userEmail: actor?.email,
      role: actor?.role,
      action: 'Create',
      entity: 'User',
      entityId: created.id,
      newValue: this.sanitize(created),
    });

    return this.sanitize(created);
  }

  async update(id: number, dto: any, actor: any) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('User not found');

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        phone: dto.phone ?? existing.phone,
        role: dto.role ?? existing.role,
        department: dto.department ?? existing.department,
        assignedArea: dto.assignedArea ?? existing.assignedArea,
        language: dto.language ?? existing.language,
        status: dto.status ?? existing.status,
      },
    });

    await this.auditService.log({
      userId: actor?.sub,
      userEmail: actor?.email,
      role: actor?.role,
      action: 'Update',
      entity: 'User',
      entityId: id,
      oldValue: this.sanitize(existing),
      newValue: this.sanitize(updated),
    });

    return this.sanitize(updated);
  }

  async remove(id: number, actor: any) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('User not found');
    await this.prisma.user.delete({ where: { id } });

    await this.auditService.log({
      userId: actor?.sub,
      userEmail: actor?.email,
      role: actor?.role,
      action: 'Delete',
      entity: 'User',
      entityId: id,
      oldValue: this.sanitize(existing),
    });

    return { deleted: true, id };
  }
}
