import { Response } from 'express';
import { PrismaNotificationsRepository } from '../../database/repositories/PrismaNotificationsRepository';
import { AuthRequest } from '../middlewares/auth.middleware';

const notificationsRepo = new PrismaNotificationsRepository();

export class NotificationsController {
  async list(req: AuthRequest, res: Response) {
    const { unread } = req.query;
    const notifications = await notificationsRepo.findByUserId(
      req.user!.id,
      unread === 'true',
    );
    return res.json(notifications);
  }

  async markAsRead(req: AuthRequest, res: Response) {
    await notificationsRepo.markAsRead(req.params.id);
    return res.status(204).send();
  }

  async markAllAsRead(req: AuthRequest, res: Response) {
    await notificationsRepo.markAllAsRead(req.user!.id);
    return res.status(204).send();
  }

  async delete(req: AuthRequest, res: Response) {
    await notificationsRepo.delete(req.params.id);
    return res.status(204).send();
  }
}
