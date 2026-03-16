import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../../../shared/errors/AppError';
import { logger } from '../../../shared/utils/logger';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
    });
  }

  if (err instanceof ZodError) {
    return res.status(422).json({
      status: 'error',
      message: 'Dados inválidos',
      errors: err.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
    });
  }

  logger.error(err);

  return res.status(500).json({
    status: 'error',
    message: 'Erro interno do servidor',
  });
}
