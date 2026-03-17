import { Prisma } from '@prisma/client';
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
      message: 'Dados invalidos',
      errors: err.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'campo unico';

      return res.status(409).json({
        status: 'error',
        message: `Ja existe um registro com este valor (${target})`,
        code: err.code,
      });
    }

    return res.status(400).json({
      status: 'error',
      message: 'Erro de banco de dados',
      code: err.code,
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    return res.status(400).json({
      status: 'error',
      message: 'Dados invalidos para operacao no banco',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }

  logger.error(err);

  return res.status(500).json({
    status: 'error',
    message: 'Erro interno do servidor',
    details: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
}
