import { IProfessionalsRepository } from '../../../domain/repositories/IProfessionalsRepository';
import { NotFoundError } from '../../../shared/errors/AppError';

export class ListProfessionalsUseCase {
  constructor(private professionalsRepository: IProfessionalsRepository) {}

  async execute(page = 1, limit = 20) {
    return this.professionalsRepository.findAll(page, limit);
  }
}

export class GetProfessionalUseCase {
  constructor(private professionalsRepository: IProfessionalsRepository) {}

  async execute(id: string) {
    const professional = await this.professionalsRepository.findById(id);
    if (!professional) throw new NotFoundError('Profissional não encontrado');
    return professional;
  }
}

export class UpdateProfessionalUseCase {
  constructor(private professionalsRepository: IProfessionalsRepository) {}

  async execute(id: string, data: { bio?: string; specialties?: string[]; isAvailable?: boolean }) {
    const professional = await this.professionalsRepository.findById(id);
    if (!professional) throw new NotFoundError('Profissional não encontrado');
    return this.professionalsRepository.update(id, data);
  }
}

export class GetAvailabilitiesUseCase {
  constructor(private professionalsRepository: IProfessionalsRepository) {}

  async execute(professionalId: string) {
    const professional = await this.professionalsRepository.findById(professionalId);
    if (!professional) throw new NotFoundError('Profissional não encontrado');
    return this.professionalsRepository.getAvailabilities(professionalId);
  }
}

export class SetAvailabilityUseCase {
  constructor(private professionalsRepository: IProfessionalsRepository) {}

  async execute(professionalId: string, dayOfWeek: number, startTime: string, endTime: string) {
    const professional = await this.professionalsRepository.findById(professionalId);
    if (!professional) throw new NotFoundError('Profissional não encontrado');
    return this.professionalsRepository.setAvailability({ professionalId, dayOfWeek, startTime, endTime });
  }
}

export class FindAvailableProfessionalsUseCase {
  constructor(private professionalsRepository: IProfessionalsRepository) {}

  async execute(serviceId: string, date: Date, excludeAppointmentId?: string) {
    return this.professionalsRepository.findAvailableForService(serviceId, date, excludeAppointmentId);
  }
}
