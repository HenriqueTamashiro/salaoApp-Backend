export type UserRole = 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  passwordHash: string;
  role: UserRole;
  avatarUrl?: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Client {
  id: string;
  userId: string;
  birthDate?: Date | null;
  notes?: string | null;
  createdAt: Date;
  updatedAt: Date;
  user?: Omit<User, 'passwordHash'>;
}

export interface Professional {
  id: string;
  userId: string;
  bio?: string | null;
  specialties: string[];
  isAvailable: boolean;
  createdAt: Date;
  updatedAt: Date;
  user?: Omit<User, 'passwordHash'>;
}

export type ServiceCategory = 'HAIR' | 'NAILS' | 'FACE' | 'MASSAGE' | 'MAKEUP' | 'OTHER';

export interface Service {
  id: string;
  title: string;
  description: string;
  price: number;
  durationMin: number;
  category: ServiceCategory;
  imageUrl?: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'NO_SHOW';

export interface Appointment {
  id: string;
  clientId: string;
  professionalId: string;
  serviceId: string;
  scheduledAt: Date;
  endsAt: Date;
  status: AppointmentStatus;
  totalPrice: number;
  notes?: string | null;
  cancelReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
  client?: Client;
  professional?: Professional;
  service?: Service;
}

export interface Availability {
  id: string;
  professionalId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

export interface Review {
  id: string;
  appointmentId: string;
  clientId: string;
  rating: number;
  comment?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  isRead: boolean;
  type: string;
  createdAt: Date;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject?: string | null;
  message: string;
  isRead: boolean;
  createdAt: Date;
}
