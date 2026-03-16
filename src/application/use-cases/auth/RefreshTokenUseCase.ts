import { IUsersRepository } from '../../../domain/repositories/IUsersRepository';
import { ITokenProvider } from '../../../domain/services/ITokenProvider';
import { UnauthorizedError } from '../../../shared/errors/AppError';

interface RefreshTokenRequest {
  refreshToken: string;
}

interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
}

export class RefreshTokenUseCase {
  constructor(
    private usersRepository: IUsersRepository,
    private tokenProvider: ITokenProvider,
  ) {}

  async execute({ refreshToken }: RefreshTokenRequest): Promise<RefreshTokenResponse> {
    const payload = this.tokenProvider.verifyRefreshToken(refreshToken);

    const user = await this.usersRepository.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedError('Usuário não encontrado');
    }

    const newAccessToken = this.tokenProvider.generateAccessToken({ sub: user.id, role: user.role });
    const newRefreshToken = this.tokenProvider.generateRefreshToken({ sub: user.id, role: user.role });

    return { accessToken: newAccessToken, refreshToken: newRefreshToken };
  }
}
