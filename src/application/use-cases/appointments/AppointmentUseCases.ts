import { IAppointmentsRepository } from '../../../domain/repositories/IAppointmentsRepository';
import { IServicesRepository } from '../../../domain/repositories/IServicesRepository';
import { IClientsRepository } from '../../../domain/repositories/IClientsRepository';
import { IProfessionalsRepository } from '../../../domain/repositories/IProfessionalsRepository';
import { INotificationsRepository } from '../../../domain/repositories/INotificationsRepository';
import { IMailProvider } from '../../../domain/services/IMailProvider';
import { AppError, NotFoundError, ConflictError, ForbiddenError } from '../../../shared/errors/AppError';
import { AppointmentStatus, FindAppointmentsFilters } from '../../../domain/repositories/IAppointmentsRepository';

interface CreateAppointmentRequest {
  clientId: string;
  professionalId: string;
  serviceId: string;
  scheduledAt: Date;
  notes?: string;
}

export class CreateAppointmentUseCase {
  constructor(
    private appointmentsRepository: IAppointmentsRepository,
    private servicesRepository: IServicesRepository,
    private clientsRepository: IClientsRepository,
    private professionalsRepository: IProfessionalsRepository,
    private notificationsRepository: INotificationsRepository,
    private mailProvider: IMailProvider,
  ) {}

  async execute({ clientId, professionalId, serviceId, scheduledAt, notes }: CreateAppointmentRequest) {
    const [service, client, professional] = await Promise.all([
      this.servicesRepository.findById(serviceId),
      this.clientsRepository.findById(clientId),
      this.professionalsRepository.findById(professionalId),
    ]);

    if (!service || !service.isActive) throw new NotFoundError('Serviço não encontrado ou inativo');
    if (!client) throw new NotFoundError('Cliente não encontrado');
    if (!professional || !professional.isAvailable) throw new NotFoundError('Profissional não encontrado ou indisponível');

    const endsAt = new Date(scheduledAt.getTime() + service.durationMin * 60 * 1000);

    const conflict = await this.appointmentsRepository.findConflict(professionalId, scheduledAt, endsAt);
    if (conflict) throw new ConflictError('Horário indisponível. O profissional já tem um agendamento nesse período.');

    const appointment = await this.appointmentsRepository.create({
      clientId,
      professionalId,
      serviceId,
      scheduledAt,
      endsAt,
      totalPrice: service.price,
      notes,
    });

    // Notify client
    await this.notificationsRepository.create({
      userId: client.userId,
      title: 'Agendamento confirmado! ✂️',
      message: `Seu agendamento de ${service.title} foi confirmado para ${scheduledAt.toLocaleString('pt-BR')}.`,
      type: 'appointment_confirmed',
    });

    // Notify professional
    await this.notificationsRepository.create({
      userId: professional.userId,
      title: 'Novo agendamento',
      message: `Você tem um novo agendamento de ${service.title} em ${scheduledAt.toLocaleString('pt-BR')}.`,
      type: 'appointment_new',
    });

    // Send confirmation email
    if (client.user?.email) {
      await this.mailProvider.sendMail({
        to: { name: client.user.name, email: client.user.email },
        subject: `✂️ Agendamento confirmado — ${service.title}`,
        html: `
          <h2>Olá, ${client.user.name}! 👋</h2>
          <p>Seu agendamento foi confirmado com sucesso!</p>
          <ul>
            <li><strong>Serviço:</strong> ${service.title}</li>
            <li><strong>Profissional:</strong> ${professional.user?.name}</li>
            <li><strong>Data/Hora:</strong> ${scheduledAt.toLocaleString('pt-BR')}</li>
            <li><strong>Duração:</strong> ${service.durationMin} minutos</li>
            <li><strong>Valor:</strong> R$ ${Number(service.price).toFixed(2)}</li>
          </ul>
          <p>Endereço: ${process.env.SALON_ADDRESS}</p>
          <p>Até logo! — <strong>${process.env.SALON_NAME}</strong></p>
        `,
      });
    }

    return appointment;
  }
}

export class ListAppointmentsUseCase {
  constructor(private appointmentsRepository: IAppointmentsRepository) {}

  async execute(filters: FindAppointmentsFilters) {
    return this.appointmentsRepository.findAll(filters);
  }
}

export class GetAppointmentUseCase {
  constructor(private appointmentsRepository: IAppointmentsRepository) {}

  async execute(id: string, requesterId: string, requesterRole: string) {
    const appointment = await this.appointmentsRepository.findById(id);
    if (!appointment) throw new NotFoundError('Agendamento não encontrado');

    const isOwner =
      appointment.client?.userId === requesterId ||
      appointment.professional?.userId === requesterId;

    if (requesterRole === 'CLIENT' && !isOwner) throw new ForbiddenError();

    return appointment;
  }
}

export class CancelAppointmentUseCase {
  constructor(
    private appointmentsRepository: IAppointmentsRepository,
    private notificationsRepository: INotificationsRepository,
    private mailProvider: IMailProvider,
  ) {}

  async execute(id: string, requesterId: string, requesterRole: string, cancelReason?: string) {
    const appointment = await this.appointmentsRepository.findById(id);
    if (!appointment) throw new NotFoundError('Agendamento não encontrado');

    if (appointment.status === 'CANCELLED') throw new AppError('Agendamento já está cancelado');
    if (appointment.status === 'COMPLETED') throw new AppError('Não é possível cancelar um agendamento concluído');

    const isOwner =
      appointment.client?.userId === requesterId ||
      appointment.professional?.userId === requesterId;

    if (requesterRole === 'CLIENT' && !isOwner) throw new ForbiddenError();

    const updated = await this.appointmentsRepository.update(id, {
      status: 'CANCELLED',
      cancelReason,
    });

    if (appointment.client?.userId) {
      await this.notificationsRepository.create({
        userId: appointment.client.userId,
        title: 'Agendamento cancelado',
        message: `Seu agendamento de ${appointment.service?.title} foi cancelado.`,
        type: 'appointment_cancelled',
      });
    }

    return updated;
  }
}

export class UpdateAppointmentStatusUseCase {
  constructor(private appointmentsRepository: IAppointmentsRepository) {}

  async execute(id: string, status: AppointmentStatus) {
    const appointment = await this.appointmentsRepository.findById(id);
    if (!appointment) throw new NotFoundError('Agendamento não encontrado');
    return this.appointmentsRepository.update(id, { status });
  }
}

export class DashboardUseCase {
  constructor(private appointmentsRepository: IAppointmentsRepository) {}

  async execute() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const [statusCounts, revenue, upcoming] = await Promise.all([
      this.appointmentsRepository.countByStatus(startOfMonth, endOfMonth),
      this.appointmentsRepository.revenueByPeriod(startOfMonth, endOfMonth),
      this.appointmentsRepository.findAll({
        from: now,
        status: 'CONFIRMED',
        limit: 5,
        page: 1,
      }),
    ]);

    return { statusCounts, revenue, upcomingAppointments: upcoming.appointments };
  }
}
