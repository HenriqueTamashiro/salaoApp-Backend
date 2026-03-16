import { Request, Response } from 'express';
import { SendContactMessageUseCase, ListContactMessagesUseCase } from '../../../application/use-cases/contact/ContactUseCases';
import { PrismaContactRepository } from '../../database/repositories/PrismaContactRepository';
import { NodemailerMailProvider } from '../../providers/NodemailerMailProvider';

const contactRepo = new PrismaContactRepository();
const mailProvider = new NodemailerMailProvider();

export class ContactController {
  async send(req: Request, res: Response) {
    const useCase = new SendContactMessageUseCase(contactRepo, mailProvider);
    const result = await useCase.execute(req.body);
    return res.status(201).json({ message: 'Mensagem enviada com sucesso!', id: result.id });
  }

  async list(req: Request, res: Response) {
    const { page, limit } = req.query;
    const useCase = new ListContactMessagesUseCase(contactRepo);
    const result = await useCase.execute(Number(page ?? 1), Number(limit ?? 20));
    return res.json(result);
  }

  async markAsRead(req: Request, res: Response) {
    await contactRepo.markAsRead(req.params.id);
    return res.status(204).send();
  }
}
