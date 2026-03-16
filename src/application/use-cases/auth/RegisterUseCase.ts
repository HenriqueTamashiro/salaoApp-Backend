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
    const emailExists = await this.usersRepository.findByEmail(email);
    if (emailExists) {
      throw new ConflictError('E-mail já cadastrado');
    }

    const passwordHash = await this.hashProvider.hash(password);
    const user = await this.usersRepository.create({ name, email, phone, passwordHash, role: 'CLIENT' });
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
