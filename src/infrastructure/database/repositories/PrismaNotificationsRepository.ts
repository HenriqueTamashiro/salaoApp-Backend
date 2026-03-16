import { prisma } from '../prisma/client';
import { INotificationsRepository, CreateNotificationDTO } from '../../../domain/repositories/INotificationsRepository';
import { Notification } from '../../../domain/entities';

export class PrismaNotificationsRepository implements INotificationsRepository {
  async findByUserId(userId: string, onlyUnread = false): Promise<Notification[]> {
    return prisma.notification.findMany({
      where: { userId, ...(onlyUnread && { isRead: false }) },
      orderBy: { createdAt: 'desc' },
    }) as Promise<Notification[]>;
  }

  async create(data: CreateNotificationDTO): Promise<Notification> {
    return prisma.notification.create({ data }) as Promise<Notification>;
  }

  async markAsRead(id: string): Promise<void> {
    await prisma.notification.update({ where: { id }, data: { isRead: true } });
  }

  async markAllAsRead(userId: string): Promise<void> {
    await prisma.notification.updateMany({ where: { userId }, data: { isRead: true } });
  }

  async delete(id: string): Promise<void> {
    await prisma.notification.delete({ where: { id } });
  }
}
