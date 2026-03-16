import { IUsersRepository } from '../../../domain/repositories/IUsersRepository';
import { NotFoundError } from '../../../shared/errors/AppError';

export class GetProfileUseCase {
  constructor(private usersRepository: IUsersRepository) {}

  async execute(userId: string) {
    const user = await this.usersRepository.findById(userId);
    if (!user) throw new NotFoundError('Usuário não encontrado');

    const { passwordHash, ...profile } = user;
    return profile;
  }
}

export class UpdateProfileUseCase {
  constructor(private usersRepository: IUsersRepository) {}

  async execute(userId: string, data: { name?: string; phone?: string; avatarUrl?: string }) {
    const user = await this.usersRepository.findById(userId);
    if (!user) throw new NotFoundError('Usuário não encontrado');

    const updated = await this.usersRepository.update(userId, data);
    const { passwordHash, ...profile } = updated;
    return profile;
  }
}
