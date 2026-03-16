import { Review } from '../entities';

export interface CreateReviewDTO {
  appointmentId: string;
  clientId: string;
  rating: number;
  comment?: string;
}

export interface IReviewsRepository {
  findById(id: string): Promise<Review | null>;
  findByAppointmentId(appointmentId: string): Promise<Review | null>;
  findAll(page: number, limit: number): Promise<{ reviews: Review[]; total: number }>;
  averageRating(): Promise<number>;
  create(data: CreateReviewDTO): Promise<Review>;
  delete(id: string): Promise<void>;
}
