import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2, 'Nome deve ter ao menos 2 caracteres'),
  email: z.string().email('E-mail invalido'),
  phone: z.string().optional(),
  password: z
    .string()
    .min(6, 'Senha deve ter ao menos 6 caracteres')
    .regex(/[A-Z]/, 'Senha deve conter ao menos uma letra maiuscula')
    .regex(/[0-9]/, 'Senha deve conter ao menos um numero'),
});

export const loginSchema = z.object({
  email: z.string().email('E-mail invalido'),
  password: z.string().min(1, 'Senha obrigatoria'),
});

export const updateProfileSchema = z.object({
  name: z.string().min(2, 'Nome deve ter ao menos 2 caracteres').optional(),
  email: z.string().email('E-mail invalido').optional(),
  phone: z.string().optional(),
  password: z
    .string()
    .min(6, 'Senha deve ter ao menos 6 caracteres')
    .regex(/[A-Z]/, 'Senha deve conter ao menos uma letra maiuscula')
    .regex(/[0-9]/, 'Senha deve conter ao menos um numero')
    .optional(),
  avatarUrl: z.string().url('Avatar invalido').optional(),
});

export const createAppointmentSchema = z.object({
  professionalId: z.string().uuid('ID do profissional invalido'),
  serviceId: z.string().uuid('ID do servico invalido'),
  scheduledAt: z.string().datetime('Data/hora invalida'),
  notes: z.string().optional(),
});

export const rescheduleAppointmentSchema = z.object({
  scheduledAt: z.string().datetime('Data/hora invalida'),
  notes: z.string().optional(),
});

export const createServiceSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(5),
  price: z.number().positive(),
  durationMin: z.number().int().positive(),
  category: z.enum(['HAIR', 'NAILS', 'FACE', 'MASSAGE', 'MAKEUP', 'OTHER']),
  imageUrl: z.string().url().optional(),
});

export const updateServiceSchema = createServiceSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const createReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().optional(),
});

export const contactMessageSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  subject: z.string().optional(),
  message: z.string().min(10, 'Mensagem deve ter ao menos 10 caracteres'),
});

export const availabilitySchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:MM'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:MM'),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});
