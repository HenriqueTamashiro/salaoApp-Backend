import { prisma } from '../prisma/client';
import {
  IProfessionalsRepository,
  CreateProfessionalDTO,
  UpdateProfessionalDTO,
  SetAvailabilityDTO,
} from '../../../domain/repositories/IProfessionalsRepository';
import { Professional, Availability } from '../../../domain/entities';

export class PrismaProfessionalsRepository implements IProfessionalsRepository {
  private formatTime(date: Date): string {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }

  private timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  private isSameDay(start: Date, end: Date): boolean {
    return (
      start.getFullYear() === end.getFullYear() &&
      start.getMonth() === end.getMonth() &&
      start.getDate() === end.getDate()
    );
  }

  private canAcceptServiceAtSameTime(
    requestedServiceId: string,
    overlappingAppointments: Array<{ serviceId: string }>,
    activeServicesCount: number,
    linkedActiveServicesCount: number
  ): boolean {
    const handlesAllServices = activeServicesCount > 0 && linkedActiveServicesCount === activeServicesCount;

    if (!handlesAllServices) {
      return overlappingAppointments.length === 0;
    }

    return !overlappingAppointments.some((appointment) => appointment.serviceId === requestedServiceId);
  }

  private async findSchedulableProfessionals(
    serviceId: string,
    date: Date,
    excludeAppointmentId?: string,
    professionalId?: string
  ): Promise<Professional[]> {
    const service = await prisma.service.findUnique({
      where: { id: serviceId },
      select: { durationMin: true, isActive: true },
    });

    if (!service || !service.isActive) {
      return [];
    }

    const endsAt = new Date(date.getTime() + service.durationMin * 60 * 1000);
    if (!this.isSameDay(date, endsAt)) {
      return [];
    }

    const dayOfWeek = date.getDay();
    const selectedMinutes = date.getHours() * 60 + date.getMinutes();
    const endMinutes = endsAt.getHours() * 60 + endsAt.getMinutes();
    const startTime = this.formatTime(date);
    const endTime = this.formatTime(endsAt);
    const activeServicesCount = await prisma.service.count({ where: { isActive: true } });

    const result = await prisma.professional.findMany({
      where: {
        ...(professionalId ? { id: professionalId } : {}),
        isAvailable: true,
        professionalServices: { some: { serviceId } },
        availabilities: {
          some: {
            dayOfWeek,
            isActive: true,
            startTime: { lte: startTime },
            endTime: { gte: endTime },
          },
        },
      },
      include: {
        user: true,
        availabilities: {
          where: { dayOfWeek, isActive: true },
        },
        professionalServices: {
          where: { service: { isActive: true } },
          select: { serviceId: true },
        },
        appointments: {
          where: {
            id: excludeAppointmentId ? { not: excludeAppointmentId } : undefined,
            status: { notIn: ['CANCELLED', 'NO_SHOW'] },
            scheduledAt: { lt: endsAt },
            endsAt: { gt: date },
          },
          select: { serviceId: true },
        },
      },
    });

    const filtered = result.filter((professional) =>
      professional.availabilities.some((availability) => {
        const startAvailabilityMinutes = this.timeToMinutes(availability.startTime);
        const endAvailabilityMinutes = this.timeToMinutes(availability.endTime);

        return selectedMinutes >= startAvailabilityMinutes && endMinutes <= endAvailabilityMinutes;
      }) &&
      this.canAcceptServiceAtSameTime(
        serviceId,
        professional.appointments,
        activeServicesCount,
        professional.professionalServices.length
      )
    );

    return filtered as Professional[];
  }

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

  async findAvailableForService(serviceId: string, date: Date, excludeAppointmentId?: string): Promise<Professional[]> {
    return this.findSchedulableProfessionals(serviceId, date, excludeAppointmentId);
  }

  async canScheduleServiceAt(
    professionalId: string,
    serviceId: string,
    scheduledAt: Date,
    excludeAppointmentId?: string
  ): Promise<boolean> {
    const professionals = await this.findSchedulableProfessionals(
      serviceId,
      scheduledAt,
      excludeAppointmentId,
      professionalId
    );

    return professionals.length > 0;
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
