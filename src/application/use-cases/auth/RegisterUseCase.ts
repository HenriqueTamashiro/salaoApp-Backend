import { IUsersRepository } from '../../../domain/repositories/IUsersRepository';
import { IClientsRepository } from '../../../domain/repositories/IClientsRepository';
import { IHashProvider } from '../../../domain/services/IHashProvider';
import { ITokenProvider } from '../../../domain/services/ITokenProvider';
import { ConflictError } from '../../../shared/errors/AppError';

interface RegisterRequest {
  name: string;
  email: string;
  phone?: string;
  password: string;
}

interface RegisterResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

export class RegisterUseCase {
  constructor(
    private usersRepository: IUsersRepository,
    private clientsRepository: IClientsRepository,
    private hashProvider: IHashProvider,
    private tokenProvider: ITokenProvider,
  ) {}

  async execute({ name, email, phone, password }: RegisterRequest): Promise<RegisterResponse> {
    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone?.trim();

    const existingUser = await this.usersRepository.findByEmail(normalizedEmail);
    if (existingUser) {
      if (existingUser.role !== 'CLIENT') {
        throw new ConflictError('Este e-mail ja esta vinculado a outro perfil');
      }

      const passwordMatch = await this.hashProvider.compare(password, existingUser.passwordHash);
      if (!passwordMatch) {
        throw new ConflictError('Este e-mail ja esta cadastrado');
      }

      const existingClient = await this.clientsRepository.findByUserId(existingUser.id);
      if (!existingClient) {
        await this.clientsRepository.create({ userId: existingUser.id });
      }

      const accessToken = this.tokenProvider.generateAccessToken({ sub: existingUser.id, role: existingUser.role });
      const refreshToken = this.tokenProvider.generateRefreshToken({ sub: existingUser.id, role: existingUser.role });

      return {
        accessToken,
        refreshToken,
        user: {
          id: existingUser.id,
          name: existingUser.name,
          email: existingUser.email,
          role: existingUser.role,
        },
      };
    }

    const passwordHash = await this.hashProvider.hash(password);
    const user = await this.usersRepository.create({
      name: normalizedName,
      email: normalizedEmail,
      phone: normalizedPhone,
      passwordHash,
      role: 'CLIENT',
    });

    await this.clientsRepository.create({ userId: user.id });

    const accessToken = this.tokenProvider.generateAccessToken({ sub: user.id, role: user.role });
    const refreshToken = this.tokenProvider.generateRefreshToken({ sub: user.id, role: user.role });

    return {
      accessToken,
      refreshToken,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  }
}
