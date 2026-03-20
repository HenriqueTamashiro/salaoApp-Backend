import { Request, Response } from 'express';
import {
  ListProfessionalsUseCase,
  GetProfessionalUseCase,
  UpdateProfessionalUseCase,
  GetAvailabilitiesUseCase,
  SetAvailabilityUseCase,
  FindAvailableProfessionalsUseCase,
} from '../../../application/use-cases/professionals/ProfessionalUseCases';
import { PrismaProfessionalsRepository } from '../../database/repositories/PrismaProfessionalsRepository';
import { AuthRequest } from '../middlewares/auth.middleware';

const profRepo = new PrismaProfessionalsRepository();

export class ProfessionalsController {
  async list(req: Request, res: Response) {
    const { page, limit } = req.query;
    const useCase = new ListProfessionalsUseCase(profRepo);
    const result = await useCase.execute(Number(page ?? 1), Number(limit ?? 20));
    return res.json(result);
  }

  async get(req: Request, res: Response) {
    const useCase = new GetProfessionalUseCase(profRepo);
    const result = await useCase.execute(req.params.id);
    return res.json(result);
  }

  async update(req: AuthRequest, res: Response) {
    const useCase = new UpdateProfessionalUseCase(profRepo);
    const professional = await profRepo.findByUserId(req.user!.id);
    const result = await useCase.execute(professional!.id, req.body);
    return res.json(result);
  }

  async getAvailabilities(req: Request, res: Response) {
    const useCase = new GetAvailabilitiesUseCase(profRepo);
    const result = await useCase.execute(req.params.id);
    return res.json(result);
  }

  async setAvailability(req: AuthRequest, res: Response) {
    const useCase = new SetAvailabilityUseCase(profRepo);
    const professional = await profRepo.findByUserId(req.user!.id);
    const { dayOfWeek, startTime, endTime } = req.body;
    const result = await useCase.execute(professional!.id, dayOfWeek, startTime, endTime);
    return res.json(result);
  }

  async findAvailable(req: Request, res: Response) {
    const useCase = new FindAvailableProfessionalsUseCase(profRepo);
    const { serviceId, date, excludeAppointmentId } = req.query as {
      serviceId: string;
      date: string;
      excludeAppointmentId?: string;
    };
    const result = await useCase.execute(serviceId, new Date(date), excludeAppointmentId);
    return res.json(result);
  }
}
