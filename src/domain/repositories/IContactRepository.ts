import { ContactMessage } from '../entities';

export interface CreateContactMessageDTO {
  name: string;
  email: string;
  subject?: string;
  message: string;
}

export interface IContactRepository {
  findAll(page: number, limit: number): Promise<{ messages: ContactMessage[]; total: number }>;
  create(data: CreateContactMessageDTO): Promise<ContactMessage>;
  markAsRead(id: string): Promise<void>;
}
