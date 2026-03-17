import { IUsersRepository } from '../../../domain/repositories/IUsersRepository';
import { IHashProvider } from '../../../domain/services/IHashProvider';
import { ConflictError, NotFoundError } from '../../../shared/errors/AppError';

export class GetProfileUseCase {
  constructor(private usersRepository: IUsersRepository) {}

  async execute(userId: string) {
    const user = await this.usersRepository.findById(userId);
    if (!user) throw new NotFoundError('Usuario nao encontrado');

    const { passwordHash, ...profile } = user;
    return profile;
  }
}

export class UpdateProfileUseCase {
  constructor(
    private usersRepository: IUsersRepository,
    private hashProvider: IHashProvider,
  ) {}

  async execute(
    userId: string,
    data: { name?: string; email?: string; phone?: string; password?: string; avatarUrl?: string },
  ) {
    const user = await this.usersRepository.findById(userId);
    if (!user) throw new NotFoundError('Usuario nao encontrado');

    const normalizedName = data.name?.trim();
    const normalizedEmail = data.email?.trim().toLowerCase();
    const normalizedPhone = data.phone?.trim();

    if (normalizedEmail && normalizedEmail !== user.email) {
      const emailInUse = await this.usersRepository.findByEmail(normalizedEmail);
      if (emailInUse && emailInUse.id !== userId) {
        throw new ConflictError('Este e-mail ja esta cadastrado');
      }
    }

    const nextPasswordHash = data.password
      ? await this.hashProvider.hash(data.password)
      : undefined;

    const updated = await this.usersRepository.update(userId, {
      name: normalizedName,
      email: normalizedEmail,
      phone: normalizedPhone,
      passwordHash: nextPasswordHash,
      avatarUrl: data.avatarUrl,
    });

    const { passwordHash, ...profile } = updated;
    return profile;
  }
}
