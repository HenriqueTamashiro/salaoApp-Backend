import { prisma } from '../prisma/client';
import {
  IServicesRepository,
  CreateServiceDTO,
  UpdateServiceDTO,
  FindServicesFilters,
} from '../../../domain/repositories/IServicesRepository';
import { Service } from '../../../domain/entities';

export class PrismaServicesRepository implements IServicesRepository {
  async findById(id: string): Promise<Service | null> {
    return prisma.service.findUnique({ where: { id } }) as Promise<Service | null>;
  }

  async findAll({ category, isActive, page = 1, limit = 20 }: FindServicesFilters): Promise<{ services: Service[]; total: number }> {
    const where = {
      ...(category && { category }),
      ...(isActive !== undefined && { isActive }),
    };
    const skip = (page - 1) * limit;

    const [services, total] = await prisma.$transaction([
      prisma.service.findMany({ where, skip, take: limit, orderBy: { title: 'asc' } }),
      prisma.service.count({ where }),
    ]);

    return { services: services as Service[], total };
  }

  async create(data: CreateServiceDTO): Promise<Service> {
    return prisma.service.create({ data }) as Promise<Service>;
  }

  async update(id: string, data: UpdateServiceDTO): Promise<Service> {
    return prisma.service.update({ where: { id }, data }) as Promise<Service>;
  }

  async delete(id: string): Promise<void> {
    await prisma.service.update({ where: { id }, data: { isActive: false } });
  }
}
