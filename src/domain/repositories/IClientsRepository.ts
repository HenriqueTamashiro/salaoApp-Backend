import { Client } from '../entities';

export interface CreateClientDTO {
  userId: string;
  birthDate?: Date;
  notes?: string;
}

export interface UpdateClientDTO {
  birthDate?: Date;
  notes?: string;
}

export interface IClientsRepository {
  findById(id: string): Promise<Client | null>;
  findByUserId(userId: string): Promise<Client | null>;
  findAll(page: number, limit: number): Promise<{ clients: Client[]; total: number }>;
  create(data: CreateClientDTO): Promise<Client>;
  update(id: string, data: UpdateClientDTO): Promise<Client>;
}
