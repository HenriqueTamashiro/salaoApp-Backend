import { Request, Response } from 'express';
import {
  AcceptAppointmentUseCase,
  CreateAppointmentUseCase,
  ListAppointmentsUseCase,
  GetAppointmentUseCase,
  CancelAppointmentUseCase,
  UpdateAppointmentStatusUseCase,
  DashboardUseCase,
  RescheduleAppointmentUseCase,
} from '../../../application/use-cases/appointments/AppointmentUseCases';
import { PrismaAppointmentsRepository } from '../../database/repositories/PrismaAppointmentsRepository';
import { PrismaServicesRepository } from '../../database/repositories/PrismaServicesRepository';
import { PrismaClientsRepository } from '../../database/repositories/PrismaClientsRepository';
import { PrismaProfessionalsRepository } from '../../database/repositories/PrismaProfessionalsRepository';
import { PrismaNotificationsRepository } from '../../database/repositories/PrismaNotificationsRepository';
import { NodemailerMailProvider } from '../../providers/NodemailerMailProvider';
import { AuthRequest } from '../middlewares/auth.middleware';
import { AppointmentStatus } from '../../../domain/entities';

const appointmentsRepo = new PrismaAppointmentsRepository();
const servicesRepo = new PrismaServicesRepository();
const clientsRepo = new PrismaClientsRepository();
const profRepo = new PrismaProfessionalsRepository();
const notificationsRepo = new PrismaNotificationsRepository();
const mailProvider = new NodemailerMailProvider();

export class AppointmentsController {
  async create(req: AuthRequest, res: Response) {
    const client = await clientsRepo.findByUserId(req.user!.id);

    const useCase = new CreateAppointmentUseCase(
      appointmentsRepo,
      servicesRepo,
      clientsRepo,
      profRepo,
      notificationsRepo,
      mailProvider,
    );

    const result = await useCase.execute({
      clientId: client!.id,
      professionalId: req.body.professionalId,
      serviceId: req.body.serviceId,
      scheduledAt: new Date(req.body.scheduledAt),
      notes: req.body.notes,
    });

    return res.status(201).json(result);
  }

  async list(req: AuthRequest, res: Response) {
    const useCase = new ListAppointmentsUseCase(appointmentsRepo);
    const { status, from, to, page, limit } = req.query as {
      status?: AppointmentStatus;
      from?: string;
      to?: string;
      page?: string;
      limit?: string;
    };

    // Clients only see their own; admins/professionals see all
    let clientId: string | undefined;
    let professionalId: string | undefined;

    if (req.user!.role === 'CLIENT') {
      const client = await clientsRepo.findByUserId(req.user!.id);
      clientId = client?.id;
    } else if (req.user!.role === 'PROFESSIONAL') {
      const professional = await profRepo.findByUserId(req.user!.id);
      professionalId = professional?.id;
    }

    const result = await useCase.execute({
      clientId,
      professionalId,
      status,
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });

    return res.json(result);
  }

  async get(req: AuthRequest, res: Response) {
    const useCase = new GetAppointmentUseCase(appointmentsRepo);
    const result = await useCase.execute(req.params.id, req.user!.id, req.user!.role);
    return res.json(result);
  }

  async cancel(req: AuthRequest, res: Response) {
    const useCase = new CancelAppointmentUseCase(appointmentsRepo, notificationsRepo, mailProvider);
    const result = await useCase.execute(
      req.params.id,
      req.user!.id,
      req.user!.role,
      req.body.cancelReason,
    );
    return res.json(result);
  }

  async updateStatus(req: AuthRequest, res: Response) {
    const useCase = new UpdateAppointmentStatusUseCase(appointmentsRepo);
    const result = await useCase.execute(req.params.id, req.body.status as AppointmentStatus);
    return res.json(result);
  }

  async accept(req: AuthRequest, res: Response) {
    const useCase = new AcceptAppointmentUseCase(
      appointmentsRepo,
      profRepo,
      notificationsRepo,
      mailProvider,
    );
    const result = await useCase.execute(req.params.id, req.user!.id, req.user!.role);
    return res.json(result);
  }

  async reschedule(req: AuthRequest, res: Response) {
    const useCase = new RescheduleAppointmentUseCase(
      appointmentsRepo,
      servicesRepo,
      profRepo,
      notificationsRepo,
      mailProvider,
    );

    const result = await useCase.execute({
      id: req.params.id,
      requesterId: req.user!.id,
      requesterRole: req.user!.role,
      scheduledAt: new Date(req.body.scheduledAt),
      notes: req.body.notes,
    });

    return res.json(result);
  }

  async dashboard(_req: Request, res: Response) {
    const useCase = new DashboardUseCase(appointmentsRepo);
    const result = await useCase.execute();
    return res.json(result);
  }
}
