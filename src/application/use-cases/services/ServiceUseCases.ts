import { IServicesRepository, CreateServiceDTO, UpdateServiceDTO, FindServicesFilters } from '../../../domain/repositories/IServicesRepository';
import { NotFoundError } from '../../../shared/errors/AppError';

export class ListServicesUseCase {
  constructor(private servicesRepository: IServicesRepository) {}

  async execute(filters: FindServicesFilters) {
    return this.servicesRepository.findAll(filters);
  }
}

export class GetServiceUseCase {
  constructor(private servicesRepository: IServicesRepository) {}

  async execute(id: string) {
    const service = await this.servicesRepository.findById(id);
    if (!service) throw new NotFoundError('Serviço não encontrado');
    return service;
  }
}

export class CreateServiceUseCase {
  constructor(private servicesRepository: IServicesRepository) {}

  async execute(data: CreateServiceDTO) {
    return this.servicesRepository.create(data);
  }
}

export class UpdateServiceUseCase {
  constructor(private servicesRepository: IServicesRepository) {}

  async execute(id: string, data: UpdateServiceDTO) {
    const service = await this.servicesRepository.findById(id);
    if (!service) throw new NotFoundError('Serviço não encontrado');
    return this.servicesRepository.update(id, data);
  }
}

export class DeleteServiceUseCase {
  constructor(private servicesRepository: IServicesRepository) {}

  async execute(id: string) {
    const service = await this.servicesRepository.findById(id);
    if (!service) throw new NotFoundError('Serviço não encontrado');
    await this.servicesRepository.delete(id);
  }
}
