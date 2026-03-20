import { IUsersRepository } from '../../../domain/repositories/IUsersRepository';
import { IClientsRepository } from '../../../domain/repositories/IClientsRepository';
import { IProfessionalsRepository } from '../../../domain/repositories/IProfessionalsRepository';
import { IAppointmentsRepository } from '../../../domain/repositories/IAppointmentsRepository';
import { IHashProvider } from '../../../domain/services/IHashProvider';
import { ConflictError, NotFoundError } from '../../../shared/errors/AppError';

export class GetProfileUseCase {
  constructor(
    private usersRepository: IUsersRepository,
    private clientsRepository: IClientsRepository,
    private professionalsRepository: IProfessionalsRepository,
    private appointmentsRepository: IAppointmentsRepository,
  ) {}

  async execute(userId: string) {
    const user = await this.usersRepository.findById(userId);
    if (!user) throw new NotFoundError('Usuario nao encontrado');

    const { passwordHash, ...profile } = user;

    if (user.role === 'CLIENT') {
      const client = await this.clientsRepository.findByUserId(userId);
      const appointments = client
        ? await this.appointmentsRepository.findAll({ clientId: client.id, page: 1, limit: 100 })
        : { appointments: [], total: 0 };

      return {
        ...profile,
        client,
        appointments: appointments.appointments,
        appointmentsTotal: appointments.total,
      };
    }

    if (user.role === 'PROFESSIONAL') {
      const professional = await this.professionalsRepository.findByUserId(userId);
      const appointments = professional
        ? await this.appointmentsRepository.findAll({ professionalId: professional.id, page: 1, limit: 100 })
        : { appointments: [], total: 0 };

      return {
        ...profile,
        professional,
        appointments: appointments.appointments,
        appointmentsTotal: appointments.total,
      };
    }

    const appointments = await this.appointmentsRepository.findAll({ page: 1, limit: 100 });

    return {
      ...profile,
      appointments: appointments.appointments,
      appointmentsTotal: appointments.total,
    };
  }
}

export class UpdateProfileUseCase {
  constructor(
    private usersRepository: IUsersRepository,
    private hashProvider: IHashProvider,
  ) {}

  async execute(
    userId: string,
    data: { name?: string; email?: string; phone?: string; password?: string; avatarUrl?: string },
  ) {
    const user = await this.usersRepository.findById(userId);
    if (!user) throw new NotFoundError('Usuario nao encontrado');

    const normalizedName = data.name?.trim();
    const normalizedEmail = data.email?.trim().toLowerCase();
    const normalizedPhone = data.phone?.trim();

    if (normalizedEmail && normalizedEmail !== user.email) {
      const emailInUse = await this.usersRepository.findByEmail(normalizedEmail);
      if (emailInUse && emailInUse.id !== userId) {
        throw new ConflictError('Este e-mail ja esta cadastrado');
      }
    }

    const nextPasswordHash = data.password
      ? await this.hashProvider.hash(data.password)
      : undefined;

    const updated = await this.usersRepository.update(userId, {
      name: normalizedName,
      email: normalizedEmail,
      phone: normalizedPhone,
      passwordHash: nextPasswordHash,
      avatarUrl: data.avatarUrl,
    });

    const { passwordHash, ...profile } = updated;
    return profile;
  }
}
