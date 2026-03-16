import { prisma } from '../prisma/client';
import { IClientsRepository, CreateClientDTO, UpdateClientDTO } from '../../../domain/repositories/IClientsRepository';
import { Client } from '../../../domain/entities';

export class PrismaClientsRepository implements IClientsRepository {
  async findById(id: string): Promise<Client | null> {
    const result = await prisma.client.findUnique({
      where: { id },
      include: { user: true },
    });
    return result as Client | null;
  }

  async findByUserId(userId: string): Promise<Client | null> {
    const result = await prisma.client.findUnique({
      where: { userId },
      include: { user: true },
    });
    return result as Client | null;
  }

  async findAll(page: number, limit: number): Promise<{ clients: Client[]; total: number }> {
    const skip = (page - 1) * limit;
    const [clients, total] = await prisma.$transaction([
      prisma.client.findMany({
        skip,
        take: limit,
        include: { user: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.client.count(),
    ]);
    return { clients: clients as Client[], total };
  }

  async create(data: CreateClientDTO): Promise<Client> {
    const result = await prisma.client.create({
      data,
      include: { user: true },
    });
    return result as Client;
  }

  async update(id: string, data: UpdateClientDTO): Promise<Client> {
    const result = await prisma.client.update({
      where: { id },
      data,
      include: { user: true },
    });
    return result as Client;
  }
}
