import { Professional, Availability } from '../entities';

export interface CreateProfessionalDTO {
  userId: string;
  bio?: string;
  specialties?: string[];
}

export interface UpdateProfessionalDTO {
  bio?: string;
  specialties?: string[];
  isAvailable?: boolean;
}

export interface SetAvailabilityDTO {
  professionalId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface IProfessionalsRepository {
  findById(id: string): Promise<Professional | null>;
  findByUserId(userId: string): Promise<Professional | null>;
  findAll(page: number, limit: number): Promise<{ professionals: Professional[]; total: number }>;
  findAvailableForService(serviceId: string, date: Date, excludeAppointmentId?: string): Promise<Professional[]>;
  canScheduleServiceAt(
    professionalId: string,
    serviceId: string,
    scheduledAt: Date,
    excludeAppointmentId?: string
  ): Promise<boolean>;
  create(data: CreateProfessionalDTO): Promise<Professional>;
  update(id: string, data: UpdateProfessionalDTO): Promise<Professional>;
  getAvailabilities(professionalId: string): Promise<Availability[]>;
  setAvailability(data: SetAvailabilityDTO): Promise<Availability>;
  deleteAvailability(professionalId: string, dayOfWeek: number): Promise<void>;
  addService(professionalId: string, serviceId: string, customPrice?: number): Promise<void>;
  removeService(professionalId: string, serviceId: string): Promise<void>;
}
