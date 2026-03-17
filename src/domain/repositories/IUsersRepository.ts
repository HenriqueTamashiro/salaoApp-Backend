import { User, UserRole } from '../entities';

export interface CreateUserDTO {
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  role?: UserRole;
}

export interface UpdateUserDTO {
  name?: string;
  email?: string;
  phone?: string;
  passwordHash?: string;
  avatarUrl?: string;
  isActive?: boolean;
}

export interface IUsersRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  create(data: CreateUserDTO): Promise<User>;
  update(id: string, data: UpdateUserDTO): Promise<User>;
  delete(id: string): Promise<void>;
}
