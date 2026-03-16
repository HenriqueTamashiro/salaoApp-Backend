import { prisma } from '../prisma/client';
import { IUsersRepository, CreateUserDTO, UpdateUserDTO } from '../../../domain/repositories/IUsersRepository';
import { User } from '../../../domain/entities';

export class PrismaUsersRepository implements IUsersRepository {
  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } }) as Promise<User | null>;
  }

  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } }) as Promise<User | null>;
  }

  async create(data: CreateUserDTO): Promise<User> {
    return prisma.user.create({ data }) as Promise<User>;
  }

  async update(id: string, data: UpdateUserDTO): Promise<User> {
    return prisma.user.update({ where: { id }, data }) as Promise<User>;
  }

  async delete(id: string): Promise<void> {
    await prisma.user.update({ where: { id }, data: { isActive: false } });
  }
}
