import { Request, Response } from 'express';
import { RegisterUseCase } from '../../../application/use-cases/auth/RegisterUseCase';
import { LoginUseCase } from '../../../application/use-cases/auth/LoginUseCase';
import { RefreshTokenUseCase } from '../../../application/use-cases/auth/RefreshTokenUseCase';
import { GetProfileUseCase, UpdateProfileUseCase } from '../../../application/use-cases/auth/ProfileUseCases';
import { PrismaUsersRepository } from '../../database/repositories/PrismaUsersRepository';
import { PrismaClientsRepository } from '../../database/repositories/PrismaClientsRepository';
import { PrismaProfessionalsRepository } from '../../database/repositories/PrismaProfessionalsRepository';
import { PrismaAppointmentsRepository } from '../../database/repositories/PrismaAppointmentsRepository';
import { BcryptHashProvider } from '../../providers/BcryptHashProvider';
import { JwtTokenProvider } from '../../providers/JwtTokenProvider';
import { AuthRequest } from '../middlewares/auth.middleware';

const usersRepo = new PrismaUsersRepository();
const clientsRepo = new PrismaClientsRepository();
const professionalsRepo = new PrismaProfessionalsRepository();
const appointmentsRepo = new PrismaAppointmentsRepository();
const hashProvider = new BcryptHashProvider();
const tokenProvider = new JwtTokenProvider();

export class AuthController {
  async register(req: Request, res: Response) {
    const useCase = new RegisterUseCase(usersRepo, clientsRepo, hashProvider, tokenProvider);
    const result = await useCase.execute(req.body);
    return res.status(201).json(result);
  }

  async login(req: Request, res: Response) {
    const useCase = new LoginUseCase(usersRepo, hashProvider, tokenProvider);
    const result = await useCase.execute(req.body);
    return res.json(result);
  }

  async refresh(req: Request, res: Response) {
    const useCase = new RefreshTokenUseCase(usersRepo, tokenProvider);
    const result = await useCase.execute({ refreshToken: req.body.refreshToken });
    return res.json(result);
  }

  async profile(req: AuthRequest, res: Response) {
    const useCase = new GetProfileUseCase(
      usersRepo,
      clientsRepo,
      professionalsRepo,
      appointmentsRepo,
    );
    const result = await useCase.execute(req.user!.id);
    return res.json(result);
  }

  async updateProfile(req: AuthRequest, res: Response) {
    const useCase = new UpdateProfileUseCase(usersRepo, hashProvider);
    const result = await useCase.execute(req.user!.id, req.body);
    return res.json(result);
  }
}
