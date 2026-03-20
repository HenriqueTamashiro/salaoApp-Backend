import { Appointment, AppointmentStatus } from '../entities';

export interface CreateAppointmentDTO {
  clientId: string;
  professionalId: string;
  serviceId: string;
  scheduledAt: Date;
  endsAt: Date;
  totalPrice: number;
  notes?: string;
}

export interface UpdateAppointmentDTO {
  scheduledAt?: Date;
  endsAt?: Date;
  status?: AppointmentStatus;
  notes?: string;
  cancelReason?: string;
}

export interface FindAppointmentsFilters {
  clientId?: string;
  professionalId?: string;
  status?: AppointmentStatus;
  from?: Date;
  to?: Date;
  page?: number;
  limit?: number;
}

export interface IAppointmentsRepository {
  findById(id: string): Promise<Appointment | null>;
  findAll(filters: FindAppointmentsFilters): Promise<{ appointments: Appointment[]; total: number }>;
  findConflict(professionalId: string, serviceId: string, scheduledAt: Date, endsAt: Date, excludeId?: string): Promise<Appointment | null>;
  create(data: CreateAppointmentDTO): Promise<Appointment>;
  update(id: string, data: UpdateAppointmentDTO): Promise<Appointment>;
  countByStatus(from: Date, to: Date): Promise<Record<AppointmentStatus, number>>;
  revenueByPeriod(from: Date, to: Date): Promise<number>;
}
