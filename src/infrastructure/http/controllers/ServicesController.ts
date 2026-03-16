import { Request, Response } from 'express';
import {
  ListServicesUseCase,
  GetServiceUseCase,
  CreateServiceUseCase,
  UpdateServiceUseCase,
  DeleteServiceUseCase,
} from '../../../application/use-cases/services/ServiceUseCases';
import { PrismaServicesRepository } from '../../database/repositories/PrismaServicesRepository';
import { ServiceCategory } from '../../../domain/entities';

const servicesRepo = new PrismaServicesRepository();

export class ServicesController {
  async list(req: Request, res: Response) {
    const useCase = new ListServicesUseCase(servicesRepo);
    const { category, page, limit } = req.query as {
      category?: ServiceCategory;
      page?: string;
      limit?: string;
    };
    const result = await useCase.execute({
      category,
      isActive: true,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
    return res.json(result);
  }

  async get(req: Request, res: Response) {
    const useCase = new GetServiceUseCase(servicesRepo);
    const result = await useCase.execute(req.params.id);
    return res.json(result);
  }

  async create(req: Request, res: Response) {
    const useCase = new CreateServiceUseCase(servicesRepo);
    const result = await useCase.execute(req.body);
    return res.status(201).json(result);
  }

  async update(req: Request, res: Response) {
    const useCase = new UpdateServiceUseCase(servicesRepo);
    const result = await useCase.execute(req.params.id, req.body);
    return res.json(result);
  }

  async remove(req: Request, res: Response) {
    const useCase = new DeleteServiceUseCase(servicesRepo);
    await useCase.execute(req.params.id);
    return res.status(204).send();
  }
}
