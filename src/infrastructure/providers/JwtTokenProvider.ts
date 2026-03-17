import jwt from 'jsonwebtoken';
import { ITokenProvider, TokenPayload } from '../../domain/services/ITokenProvider';
import { AppError, UnauthorizedError } from '../../shared/errors/AppError';

export class JwtTokenProvider implements ITokenProvider {
  private getRequiredEnv(name: 'JWT_SECRET' | 'JWT_REFRESH_SECRET'): string {
    const value = process.env[name];

    if (!value) {
      throw new AppError(`Configuracao ausente: defina ${name} no arquivo .env`, 500);
    }

    return value;
  }

  generateAccessToken(payload: TokenPayload): string {
    return jwt.sign(payload, this.getRequiredEnv('JWT_SECRET'), {
      expiresIn: (process.env.JWT_EXPIRES_IN ?? '7d') as jwt.SignOptions['expiresIn'],
    });
  }

  generateRefreshToken(payload: TokenPayload): string {
    return jwt.sign(payload, this.getRequiredEnv('JWT_REFRESH_SECRET'), {
      expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN ?? '30d') as jwt.SignOptions['expiresIn'],
    });
  }

  verifyAccessToken(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, this.getRequiredEnv('JWT_SECRET')) as jwt.JwtPayload;
      return { sub: decoded.sub as string, role: decoded.role as string };
    } catch {
      throw new UnauthorizedError('Token invalido ou expirado');
    }
  }

  verifyRefreshToken(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, this.getRequiredEnv('JWT_REFRESH_SECRET')) as jwt.JwtPayload;
      return { sub: decoded.sub as string, role: decoded.role as string };
    } catch {
      throw new UnauthorizedError('Refresh token invalido ou expirado');
    }
  }
}
