import { IAppointmentsRepository, FindAppointmentsFilters } from '../../../domain/repositories/IAppointmentsRepository';
import { IServicesRepository } from '../../../domain/repositories/IServicesRepository';
import { IClientsRepository } from '../../../domain/repositories/IClientsRepository';
import { IProfessionalsRepository } from '../../../domain/repositories/IProfessionalsRepository';
import { INotificationsRepository } from '../../../domain/repositories/INotificationsRepository';
import { IMailProvider } from '../../../domain/services/IMailProvider';
import { AppointmentStatus } from '../../../domain/entities';
import { AppError, ConflictError, ForbiddenError, NotFoundError } from '../../../shared/errors/AppError';

interface CreateAppointmentRequest {
  clientId: string;
  professionalId: string;
  serviceId: string;
  scheduledAt: Date;
  notes?: string;
}

interface RescheduleAppointmentRequest {
  id: string;
  requesterId: string;
  requesterRole: string;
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

    if (!service || !service.isActive) throw new NotFoundError('Servico nao encontrado ou inativo');
    if (!client) throw new NotFoundError('Cliente nao encontrado');
    if (!professional || !professional.isAvailable) throw new NotFoundError('Profissional nao encontrado ou indisponivel');

    const endsAt = new Date(scheduledAt.getTime() + service.durationMin * 60 * 1000);
    const canScheduleAtRequestedTime = await this.professionalsRepository.canScheduleServiceAt(
      professionalId,
      serviceId,
      scheduledAt
    );

    if (!canScheduleAtRequestedTime) {
      throw new ConflictError('Horario indisponivel. O profissional nao atende esse servico nesse horario.');
    }

    const conflict = await this.appointmentsRepository.findConflict(professionalId, serviceId, scheduledAt, endsAt);
    if (conflict) {
      throw new ConflictError('Horario indisponivel. O profissional ja tem um agendamento nesse periodo.');
    }

    const appointment = await this.appointmentsRepository.create({
      clientId,
      professionalId,
      serviceId,
      scheduledAt,
      endsAt,
      totalPrice: service.price,
      notes,
    });

    await this.notificationsRepository.create({
      userId: client.userId,
      title: 'Agendamento solicitado',
      message: `Recebemos sua solicitacao de ${service.title} para ${scheduledAt.toLocaleString('pt-BR')}. Aguarde a confirmacao do profissional.`,
      type: 'appointment_pending',
    });

    await this.notificationsRepository.create({
      userId: professional.userId,
      title: 'Novo agendamento pendente',
      message: `Voce recebeu uma solicitacao de ${service.title} em ${scheduledAt.toLocaleString('pt-BR')}.`,
      type: 'appointment_new',
    });

    if (client.user?.email) {
      await this.mailProvider.sendMail({
        to: { name: client.user.name, email: client.user.email },
        subject: `Solicitacao de agendamento recebida - ${service.title}`,
        html: `
          <h2>Ola, ${client.user.name}!</h2>
          <p>Recebemos sua solicitacao de agendamento.</p>
          <ul>
            <li><strong>Servico:</strong> ${service.title}</li>
            <li><strong>Profissional:</strong> ${professional.user?.name}</li>
            <li><strong>Data/Hora:</strong> ${scheduledAt.toLocaleString('pt-BR')}</li>
            <li><strong>Duracao:</strong> ${service.durationMin} minutos</li>
            <li><strong>Valor:</strong> R$ ${Number(service.price).toFixed(2)}</li>
          </ul>
          <p>Endereco: ${process.env.SALON_ADDRESS}</p>
          <p>Assim que o profissional aceitar, voce recebera a confirmacao.</p>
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
    if (!appointment) throw new NotFoundError('Agendamento nao encontrado');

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
    if (!appointment) throw new NotFoundError('Agendamento nao encontrado');

    if (appointment.status === 'CANCELLED') throw new AppError('Agendamento ja esta cancelado');
    if (appointment.status === 'COMPLETED') throw new AppError('Nao e possivel cancelar um agendamento concluido');

    const isClientOwner = appointment.client?.userId === requesterId;
    const isProfessionalOwner = appointment.professional?.userId === requesterId;
    const isAdmin = requesterRole === 'ADMIN';

    if (requesterRole === 'CLIENT' && !isClientOwner) throw new ForbiddenError();
    if (requesterRole === 'PROFESSIONAL' && !isProfessionalOwner) {
      throw new ForbiddenError('Voce so pode cancelar seus proprios agendamentos');
    }
    if (!isAdmin && requesterRole !== 'CLIENT' && requesterRole !== 'PROFESSIONAL') {
      throw new ForbiddenError();
    }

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
    if (!appointment) throw new NotFoundError('Agendamento nao encontrado');
    return this.appointmentsRepository.update(id, { status });
  }
}

export class AcceptAppointmentUseCase {
  constructor(
    private appointmentsRepository: IAppointmentsRepository,
    private professionalsRepository: IProfessionalsRepository,
    private notificationsRepository: INotificationsRepository,
    private mailProvider: IMailProvider,
  ) {}

  async execute(id: string, requesterId: string, requesterRole: string) {
    const appointment = await this.appointmentsRepository.findById(id);
    if (!appointment) throw new NotFoundError('Agendamento nao encontrado');

    if (requesterRole !== 'PROFESSIONAL' && requesterRole !== 'ADMIN') {
      throw new ForbiddenError('Voce nao tem permissao para aceitar este agendamento');
    }

    if (requesterRole === 'PROFESSIONAL') {
      const professional = await this.professionalsRepository.findByUserId(requesterId);
      if (!professional || professional.id !== appointment.professionalId) {
        throw new ForbiddenError('Voce so pode aceitar seus proprios agendamentos');
      }
    }

    if (appointment.status === 'CONFIRMED') {
      return appointment;
    }

    if (appointment.status !== 'PENDING') {
      throw new AppError('Somente agendamentos pendentes podem ser aceitos');
    }

    const updated = await this.appointmentsRepository.update(id, { status: 'CONFIRMED' });

    if (appointment.client?.userId) {
      await this.notificationsRepository.create({
        userId: appointment.client.userId,
        title: 'Agendamento confirmado',
        message: `Seu agendamento de ${appointment.service?.title} foi aceito pelo profissional.`,
        type: 'appointment_confirmed',
      });

      if (appointment.client.user?.email) {
        await this.mailProvider.sendMail({
          to: { name: appointment.client.user.name, email: appointment.client.user.email },
          subject: `Agendamento confirmado - ${appointment.service?.title}`,
          html: `
            <h2>Ola, ${appointment.client.user.name}!</h2>
            <p>Seu agendamento foi aceito pelo profissional.</p>
            <ul>
              <li><strong>Servico:</strong> ${appointment.service?.title}</li>
              <li><strong>Profissional:</strong> ${appointment.professional?.user?.name}</li>
              <li><strong>Data/Hora:</strong> ${new Date(appointment.scheduledAt).toLocaleString('pt-BR')}</li>
            </ul>
          `,
        });
      }
    }

    return updated;
  }
}

export class RescheduleAppointmentUseCase {
  constructor(
    private appointmentsRepository: IAppointmentsRepository,
    private servicesRepository: IServicesRepository,
    private professionalsRepository: IProfessionalsRepository,
    private notificationsRepository: INotificationsRepository,
    private mailProvider: IMailProvider,
  ) {}

  async execute({ id, requesterId, requesterRole, scheduledAt, notes }: RescheduleAppointmentRequest) {
    const appointment = await this.appointmentsRepository.findById(id);
    if (!appointment) throw new NotFoundError('Agendamento nao encontrado');

    if (appointment.status === 'CANCELLED' || appointment.status === 'COMPLETED' || appointment.status === 'NO_SHOW') {
      throw new AppError('Nao e possivel reagendar este agendamento');
    }

    const isClientOwner = appointment.client?.userId === requesterId;
    const isProfessionalOwner = appointment.professional?.userId === requesterId;
    const isAdmin = requesterRole === 'ADMIN';

    if (!isAdmin && !isClientOwner && !isProfessionalOwner) {
      throw new ForbiddenError();
    }

    if (requesterRole === 'PROFESSIONAL') {
      const professional = await this.professionalsRepository.findByUserId(requesterId);
      if (!professional || professional.id !== appointment.professionalId) {
        throw new ForbiddenError('Voce so pode reagendar seus proprios agendamentos');
      }
    }

    const service = await this.servicesRepository.findById(appointment.serviceId);
    if (!service || !service.isActive) throw new NotFoundError('Servico nao encontrado ou inativo');

    const endsAt = new Date(scheduledAt.getTime() + service.durationMin * 60 * 1000);
    const canScheduleAtRequestedTime = await this.professionalsRepository.canScheduleServiceAt(
      appointment.professionalId,
      appointment.serviceId,
      scheduledAt,
      appointment.id
    );

    if (!canScheduleAtRequestedTime) {
      throw new ConflictError('Horario indisponivel. O profissional nao atende esse servico nesse horario.');
    }

    const conflict = await this.appointmentsRepository.findConflict(
      appointment.professionalId,
      appointment.serviceId,
      scheduledAt,
      endsAt,
      appointment.id
    );

    if (conflict) {
      throw new ConflictError('Horario indisponivel. O profissional ja tem um agendamento nesse periodo.');
    }

    const nextStatus = requesterRole === 'CLIENT' ? 'PENDING' : appointment.status;
    const updated = await this.appointmentsRepository.update(id, {
      scheduledAt,
      endsAt,
      status: nextStatus,
      notes: notes ?? appointment.notes ?? undefined,
    });

    const formattedDate = scheduledAt.toLocaleString('pt-BR');

    if (requesterRole === 'CLIENT') {
      if (appointment.professional?.userId) {
        await this.notificationsRepository.create({
          userId: appointment.professional.userId,
          title: 'Reagendamento solicitado',
          message: `O cliente solicitou reagendar ${appointment.service?.title} para ${formattedDate}. Confirme para validar o novo horario.`,
          type: 'appointment_reschedule_requested',
        });
      }

      if (appointment.client?.userId) {
        await this.notificationsRepository.create({
          userId: appointment.client.userId,
          title: 'Reagendamento aguardando confirmacao',
          message: `Sua solicitacao de reagendamento para ${formattedDate} foi enviada ao profissional.`,
          type: 'appointment_reschedule_pending',
        });
      }

      return updated;
    }

    if (appointment.client?.userId) {
      await this.notificationsRepository.create({
        userId: appointment.client.userId,
        title: 'Agendamento reagendado',
        message: `Seu agendamento de ${appointment.service?.title} foi reagendado para ${formattedDate}.`,
        type: 'appointment_rescheduled',
      });
    }

    if (appointment.professional?.userId && isAdmin) {
      await this.notificationsRepository.create({
        userId: appointment.professional.userId,
        title: 'Agendamento reagendado',
        message: `Um agendamento de ${appointment.service?.title} foi reagendado para ${formattedDate}.`,
        type: 'appointment_rescheduled',
      });
    }

    if (appointment.client?.user?.email) {
      await this.mailProvider.sendMail({
        to: { name: appointment.client.user.name, email: appointment.client.user.email },
        subject: `Agendamento reagendado - ${appointment.service?.title}`,
        html: `
          <h2>Ola, ${appointment.client.user.name}!</h2>
          <p>Seu agendamento foi reagendado.</p>
          <ul>
            <li><strong>Servico:</strong> ${appointment.service?.title}</li>
            <li><strong>Profissional:</strong> ${appointment.professional?.user?.name}</li>
            <li><strong>Nova data/hora:</strong> ${formattedDate}</li>
          </ul>
        `,
      });
    }

    return updated;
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
