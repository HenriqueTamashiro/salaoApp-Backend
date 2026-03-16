import { prisma } from '../prisma/client';
import { IReviewsRepository, CreateReviewDTO } from '../../../domain/repositories/IReviewsRepository';
import { Review } from '../../../domain/entities';

export class PrismaReviewsRepository implements IReviewsRepository {
  async findById(id: string): Promise<Review | null> {
    return prisma.review.findUnique({ where: { id } }) as Promise<Review | null>;
  }

  async findByAppointmentId(appointmentId: string): Promise<Review | null> {
    return prisma.review.findUnique({ where: { appointmentId } }) as Promise<Review | null>;
  }

  async findAll(page: number, limit: number): Promise<{ reviews: Review[]; total: number }> {
    const skip = (page - 1) * limit;
    const [reviews, total] = await prisma.$transaction([
      prisma.review.findMany({
        skip,
        take: limit,
        include: { client: { include: { user: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.review.count(),
    ]);
    return { reviews: reviews as unknown as Review[], total };
  }

  async averageRating(): Promise<number> {
    const result = await prisma.review.aggregate({ _avg: { rating: true } });
    return result._avg.rating ?? 0;
  }

  async create(data: CreateReviewDTO): Promise<Review> {
    return prisma.review.create({ data }) as Promise<Review>;
  }

  async delete(id: string): Promise<void> {
    await prisma.review.delete({ where: { id } });
  }
}
