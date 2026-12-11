import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: { userId?: number; title: string; message: string; eventType?: string }) {
    return this.prisma.notification.create({
      data: {
        userId: input.userId,
        title: input.title,
        message: input.message,
        eventType: input.eventType || 'SYSTEM',
      },
    });
  }

  async findForUser(userId?: number) {
    return this.prisma.notification.findMany({
      where: userId ? { OR: [{ userId }, { userId: null }] } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }

  async markAllRead(userId?: number) {
    const result = await this.prisma.notification.updateMany({
      where: {
        isRead: false,
        ...(userId ? { OR: [{ userId }, { userId: null }] } : {}),
      },
      data: { isRead: true },
    });
    return { updated: result.count };
  }
}
