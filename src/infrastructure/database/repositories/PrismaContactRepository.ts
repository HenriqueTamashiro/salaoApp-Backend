import { prisma } from '../prisma/client';
import { IContactRepository, CreateContactMessageDTO } from '../../../domain/repositories/IContactRepository';
import { ContactMessage } from '../../../domain/entities';

export class PrismaContactRepository implements IContactRepository {
  async findAll(page: number, limit: number): Promise<{ messages: ContactMessage[]; total: number }> {
    const skip = (page - 1) * limit;
    const [messages, total] = await prisma.$transaction([
      prisma.contactMessage.findMany({ skip, take: limit, orderBy: { createdAt: 'desc' } }),
      prisma.contactMessage.count(),
    ]);
    return { messages: messages as ContactMessage[], total };
  }

  async create(data: CreateContactMessageDTO): Promise<ContactMessage> {
    return prisma.contactMessage.create({ data }) as Promise<ContactMessage>;
  }

  async markAsRead(id: string): Promise<void> {
    await prisma.contactMessage.update({ where: { id }, data: { isRead: true } });
  }
}
