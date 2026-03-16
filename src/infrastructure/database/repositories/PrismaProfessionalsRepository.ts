import { prisma } from '../prisma/client';
import {
  IProfessionalsRepository,
  CreateProfessionalDTO,
  UpdateProfessionalDTO,
  SetAvailabilityDTO,
} from '../../../domain/repositories/IProfessionalsRepository';
import { Professional, Availability } from '../../../domain/entities';

export class PrismaProfessionalsRepository implements IProfessionalsRepository {
  async findById(id: string): Promise<Professional | null> {
    const result = await prisma.professional.findUnique({
      where: { id },
      include: { user: true },
    });
    return result as Professional | null;
  }

  async findByUserId(userId: string): Promise<Professional | null> {
    const result = await prisma.professional.findUnique({
      where: { userId },
      include: { user: true },
    });
    return result as Professional | null;
  }

  async findAll(page: number, limit: number): Promise<{ professionals: Professional[]; total: number }> {
    const skip = (page - 1) * limit;
    const [professionals, total] = await prisma.$transaction([
      prisma.professional.findMany({
        skip,
        take: limit,
        where: { isAvailable: true },
        include: { user: true },
      }),
      prisma.professional.count({ where: { isAvailable: true } }),
    ]);
    return { professionals: professionals as Professional[], total };
  }

  async findAvailableForService(serviceId: string, date: Date): Promise<Professional[]> {
    const dayOfWeek = date.getDay();
    const result = await prisma.professional.findMany({
      where: {
        isAvailable: true,
        professionalServices: { some: { serviceId } },
        availabilities: { some: { dayOfWeek, isActive: true } },
      },
      include: { user: true },
    });
    return result as Professional[];
  }

  async create(data: CreateProfessionalDTO): Promise<Professional> {
    const result = await prisma.professional.create({
      data,
      include: { user: true },
    });
    return result as Professional;
  }

  async update(id: string, data: UpdateProfessionalDTO): Promise<Professional> {
    const result = await prisma.professional.update({
      where: { id },
      data,
      include: { user: true },
    });
    return result as Professional;
  }

  async getAvailabilities(professionalId: string): Promise<Availability[]> {
    return prisma.availability.findMany({
      where: { professionalId, isActive: true },
      orderBy: { dayOfWeek: 'asc' },
    }) as Promise<Availability[]>;
  }

  async setAvailability(data: SetAvailabilityDTO): Promise<Availability> {
    return prisma.availability.upsert({
      where: {
        professionalId_dayOfWeek: {
          professionalId: data.professionalId,
          dayOfWeek: data.dayOfWeek,
        },
      },
      update: { startTime: data.startTime, endTime: data.endTime, isActive: true },
      create: data,
    }) as Promise<Availability>;
  }

  async deleteAvailability(professionalId: string, dayOfWeek: number): Promise<void> {
    await prisma.availability.update({
      where: { professionalId_dayOfWeek: { professionalId, dayOfWeek } },
      data: { isActive: false },
    });
  }

  async addService(professionalId: string, serviceId: string, customPrice?: number): Promise<void> {
    await prisma.professionalService.upsert({
      where: { professionalId_serviceId: { professionalId, serviceId } },
      update: { customPrice },
      create: { professionalId, serviceId, customPrice },
    });
  }

  async removeService(professionalId: string, serviceId: string): Promise<void> {
    await prisma.professionalService.delete({
      where: { professionalId_serviceId: { professionalId, serviceId } },
    });
  }
}
