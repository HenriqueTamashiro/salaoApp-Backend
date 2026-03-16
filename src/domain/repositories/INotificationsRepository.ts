import { Notification } from '../entities';

export interface CreateNotificationDTO {
  userId: string;
  title: string;
  message: string;
  type: string;
}

export interface INotificationsRepository {
  findByUserId(userId: string, onlyUnread?: boolean): Promise<Notification[]>;
  create(data: CreateNotificationDTO): Promise<Notification>;
  markAsRead(id: string): Promise<void>;
  markAllAsRead(userId: string): Promise<void>;
  delete(id: string): Promise<void>;
}
