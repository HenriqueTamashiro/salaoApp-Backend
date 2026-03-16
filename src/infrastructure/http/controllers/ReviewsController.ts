import { Request, Response } from 'express';
import { CreateReviewUseCase, ListReviewsUseCase } from '../../../application/use-cases/appointments/ReviewUseCases';
import { PrismaReviewsRepository } from '../../database/repositories/PrismaReviewsRepository';
import { PrismaAppointmentsRepository } from '../../database/repositories/PrismaAppointmentsRepository';
import { AuthRequest } from '../middlewares/auth.middleware';

const reviewsRepo = new PrismaReviewsRepository();
const appointmentsRepo = new PrismaAppointmentsRepository();

export class ReviewsController {
  async create(req: AuthRequest, res: Response) {
    const useCase = new CreateReviewUseCase(reviewsRepo, appointmentsRepo);
    const result = await useCase.execute(
      req.params.appointmentId,
      req.user!.id,
      req.body.rating,
      req.body.comment,
    );
    return res.status(201).json(result);
  }

  async list(req: Request, res: Response) {
    const { page, limit } = req.query;
    const useCase = new ListReviewsUseCase(reviewsRepo);
    const result = await useCase.execute(Number(page ?? 1), Number(limit ?? 20));
    return res.json(result);
  }
}
