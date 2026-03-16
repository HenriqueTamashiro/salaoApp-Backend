import jwt from 'jsonwebtoken';
import { ITokenProvider, TokenPayload } from '../../../domain/services/ITokenProvider';
import { UnauthorizedError } from '../../../shared/errors/AppError';

export class JwtTokenProvider implements ITokenProvider {
  generateAccessToken(payload: TokenPayload): string {
    return jwt.sign(payload, process.env.JWT_SECRET as string, {
      subject: payload.sub,
      expiresIn: (process.env.JWT_EXPIRES_IN ?? '7d') as jwt.SignOptions['expiresIn'],
    });
  }

  generateRefreshToken(payload: TokenPayload): string {
    return jwt.sign(payload, process.env.JWT_REFRESH_SECRET as string, {
      subject: payload.sub,
      expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN ?? '30d') as jwt.SignOptions['expiresIn'],
    });
  }

  verifyAccessToken(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as jwt.JwtPayload;
      return { sub: decoded.sub as string, role: decoded.role as string };
    } catch {
      throw new UnauthorizedError('Token inválido ou expirado');
    }
  }

  verifyRefreshToken(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET as string) as jwt.JwtPayload;
      return { sub: decoded.sub as string, role: decoded.role as string };
    } catch {
      throw new UnauthorizedError('Refresh token inválido ou expirado');
    }
  }
}
