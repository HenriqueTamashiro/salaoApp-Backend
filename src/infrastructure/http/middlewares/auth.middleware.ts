import { Request, Response, NextFunction } from 'express';
import { JwtTokenProvider } from '../../providers/JwtTokenProvider';
import { UnauthorizedError, ForbiddenError } from '../../../shared/errors/AppError';
import { UserRole } from '../../../domain/entities';

const tokenProvider = new JwtTokenProvider();

export interface AuthRequest extends Request {
  user?: { id: string; role: UserRole };
}

export function ensureAuthenticated(req: AuthRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    throw new UnauthorizedError('Token não informado');
  }

  const token = authHeader.split(' ')[1];
  const payload = tokenProvider.verifyAccessToken(token);
  req.user = { id: payload.sub, role: payload.role as UserRole };
  next();
}

export function ensureRole(...roles: UserRole[]) {
  return (req: AuthRequest, _res: Response, next: NextFunction) => {
    if (!req.user) throw new UnauthorizedError();
    if (!roles.includes(req.user.role)) {
      throw new ForbiddenError('Você não tem permissão para realizar esta ação');
    }
    next();
  };
}
