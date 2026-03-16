import { Service, ServiceCategory } from '../entities';

export interface CreateServiceDTO {
  title: string;
  description: string;
  price: number;
  durationMin: number;
  category: ServiceCategory;
  imageUrl?: string;
}

export interface UpdateServiceDTO {
  title?: string;
  description?: string;
  price?: number;
  durationMin?: number;
  category?: ServiceCategory;
  imageUrl?: string;
  isActive?: boolean;
}

export interface FindServicesFilters {
  category?: ServiceCategory;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export interface IServicesRepository {
  findById(id: string): Promise<Service | null>;
  findAll(filters: FindServicesFilters): Promise<{ services: Service[]; total: number }>;
  create(data: CreateServiceDTO): Promise<Service>;
  update(id: string, data: UpdateServiceDTO): Promise<Service>;
  delete(id: string): Promise<void>;
}
