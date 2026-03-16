import { IReviewsRepository } from '../../../domain/repositories/IReviewsRepository';
import { IAppointmentsRepository } from '../../../domain/repositories/IAppointmentsRepository';
import { AppError, NotFoundError, ConflictError, ForbiddenError } from '../../../shared/errors/AppError';

export class CreateReviewUseCase {
  constructor(
    private reviewsRepository: IReviewsRepository,
    private appointmentsRepository: IAppointmentsRepository,
  ) {}

  async execute(appointmentId: string, clientUserId: string, rating: number, comment?: string) {
    const appointment = await this.appointmentsRepository.findById(appointmentId);
    if (!appointment) throw new NotFoundError('Agendamento não encontrado');
    if (appointment.client?.userId !== clientUserId) throw new ForbiddenError();
    if (appointment.status !== 'COMPLETED') throw new AppError('Só é possível avaliar agendamentos concluídos');

    const existing = await this.reviewsRepository.findByAppointmentId(appointmentId);
    if (existing) throw new ConflictError('Este agendamento já foi avaliado');

    return this.reviewsRepository.create({
      appointmentId,
      clientId: appointment.clientId,
      rating,
      comment,
    });
  }
}

export class ListReviewsUseCase {
  constructor(private reviewsRepository: IReviewsRepository) {}

  async execute(page = 1, limit = 20) {
    const [result, avg] = await Promise.all([
      this.reviewsRepository.findAll(page, limit),
      this.reviewsRepository.averageRating(),
    ]);
    return { ...result, averageRating: avg };
  }
}
