import { prisma } from '../prisma/client';
import {
  IAppointmentsRepository,
  CreateAppointmentDTO,
  UpdateAppointmentDTO,
  FindAppointmentsFilters,
} from '../../../domain/repositories/IAppointmentsRepository';
import { Appointment, AppointmentStatus } from '../../../domain/entities';

const includeRelations = {
  client: { include: { user: true } },
  professional: { include: { user: true } },
  service: true,
};

export class PrismaAppointmentsRepository implements IAppointmentsRepository {
  private async professionalHandlesAllActiveServices(professionalId: string): Promise<boolean> {
    const [activeServicesCount, linkedServicesCount] = await prisma.$transaction([
      prisma.service.count({ where: { isActive: true } }),
      prisma.professionalService.count({
        where: {
          professionalId,
          service: { isActive: true },
        },
      }),
    ]);

    return activeServicesCount > 0 && linkedServicesCount === activeServicesCount;
  }

  async findById(id: string): Promise<Appointment | null> {
    const result = await prisma.appointment.findUnique({
      where: { id },
      include: includeRelations,
    });
    return result as unknown as Appointment | null;
  }

  async findAll({ clientId, professionalId, status, from, to, page = 1, limit = 20 }: FindAppointmentsFilters): Promise<{ appointments: Appointment[]; total: number }> {
    const where = {
      ...(clientId && { clientId }),
      ...(professionalId && { professionalId }),
      ...(status && { status }),
      ...(from || to
        ? {
            scheduledAt: {
              ...(from && { gte: from }),
              ...(to && { lte: to }),
            },
          }
        : {}),
    };

    const skip = (page - 1) * limit;
    const [appointments, total] = await prisma.$transaction([
      prisma.appointment.findMany({
        where,
        skip,
        take: limit,
        include: includeRelations,
        orderBy: { scheduledAt: 'asc' },
      }),
      prisma.appointment.count({ where }),
    ]);

    return { appointments: appointments as unknown as Appointment[], total };
  }

  async findConflict(
    professionalId: string,
    serviceId: string,
    scheduledAt: Date,
    endsAt: Date,
    excludeId?: string
  ): Promise<Appointment | null> {
    const handlesAllServices = await this.professionalHandlesAllActiveServices(professionalId);

    const overlappingAppointments = await prisma.appointment.findMany({
      where: {
        professionalId,
        id: excludeId ? { not: excludeId } : undefined,
        status: { notIn: ['CANCELLED', 'NO_SHOW'] },
        scheduledAt: { lt: endsAt },
        endsAt: { gt: scheduledAt },
      },
      include: { service: true },
    });

    if (!handlesAllServices) {
      return (overlappingAppointments[0] as unknown as Appointment | undefined) ?? null;
    }

    const sameServiceConflict = overlappingAppointments.find((appointment) => appointment.serviceId === serviceId);
    return (sameServiceConflict as unknown as Appointment | undefined) ?? null;
  }

  async create(data: CreateAppointmentDTO): Promise<Appointment> {
    const result = await prisma.appointment.create({
      data: {
        ...data,
        totalPrice: data.totalPrice,
      },
      include: includeRelations,
    });
    return result as unknown as Appointment;
  }

  async update(id: string, data: UpdateAppointmentDTO): Promise<Appointment> {
    const result = await prisma.appointment.update({
      where: { id },
      data,
      include: includeRelations,
    });
    return result as unknown as Appointment;
  }

  async countByStatus(from: Date, to: Date): Promise<Record<AppointmentStatus, number>> {
    const statuses: AppointmentStatus[] = ['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW'];
    const counts = await Promise.all(
      statuses.map((status) =>
        prisma.appointment.count({
          where: { status, scheduledAt: { gte: from, lte: to } },
        })
      )
    );
    return Object.fromEntries(statuses.map((s, i) => [s, counts[i]])) as Record<AppointmentStatus, number>;
  }

  async revenueByPeriod(from: Date, to: Date): Promise<number> {
    const result = await prisma.appointment.aggregate({
      where: { status: 'COMPLETED', scheduledAt: { gte: from, lte: to } },
      _sum: { totalPrice: true },
    });
    return Number(result._sum.totalPrice ?? 0);
  }
}
