import { IUsersRepository } from '../../../domain/repositories/IUsersRepository';
import { IHashProvider } from '../../../domain/services/IHashProvider';
import { ITokenProvider } from '../../../domain/services/ITokenProvider';
import { UnauthorizedError } from '../../../shared/errors/AppError';

interface LoginRequest {
  email: string;
  password: string;
}

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    avatarUrl: string | null;
  };
}

export class LoginUseCase {
  constructor(
    private usersRepository: IUsersRepository,
    private hashProvider: IHashProvider,
    private tokenProvider: ITokenProvider,
  ) {}

  async execute({ email, password }: LoginRequest): Promise<LoginResponse> {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPassword = password.trim();

    const user = await this.usersRepository.findByEmail(normalizedEmail);
    if (!user || !user.isActive) {
      throw new UnauthorizedError('E-mail ou senha invalidos');
    }

    const passwordMatch = await this.hashProvider.compare(normalizedPassword, user.passwordHash);
    if (!passwordMatch) {
      throw new UnauthorizedError('E-mail ou senha invalidos');
    }

    const accessToken = this.tokenProvider.generateAccessToken({ sub: user.id, role: user.role });
    const refreshToken = this.tokenProvider.generateRefreshToken({ sub: user.id, role: user.role });

    return {
      accessToken,
      refreshToken,
      user: { id: user.id, name: user.name, email: user.email, role: user.role, avatarUrl: user.avatarUrl ?? null },
    };
  }
}
