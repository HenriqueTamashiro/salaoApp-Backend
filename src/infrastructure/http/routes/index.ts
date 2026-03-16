import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';
import { ServicesController } from '../controllers/ServicesController';
import { ProfessionalsController } from '../controllers/ProfessionalsController';
import { AppointmentsController } from '../controllers/AppointmentsController';
import { ReviewsController } from '../controllers/ReviewsController';
import { NotificationsController } from '../controllers/NotificationsController';
import { ContactController } from '../controllers/ContactController';
import { ensureAuthenticated, ensureRole } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  registerSchema,
  loginSchema,
  createAppointmentSchema,
  createServiceSchema,
  updateServiceSchema,
  createReviewSchema,
  contactMessageSchema,
  availabilitySchema,
} from '../../../shared/validators/schemas';

const router = Router();

// ─── Controllers ────────────────────────────────────────────────────────────
const auth = new AuthController();
const services = new ServicesController();
const professionals = new ProfessionalsController();
const appointments = new AppointmentsController();
const reviews = new ReviewsController();
const notifications = new NotificationsController();
const contact = new ContactController();

// ─── Auth ────────────────────────────────────────────────────────────────────
router.post('/auth/register', validate(registerSchema), auth.register.bind(auth));
router.post('/auth/login', validate(loginSchema), auth.login.bind(auth));
router.post('/auth/refresh', auth.refresh.bind(auth));
router.get('/auth/profile', ensureAuthenticated, auth.profile.bind(auth));
router.put('/auth/profile', ensureAuthenticated, auth.updateProfile.bind(auth));

// ─── Services (public list; admin CUD) ──────────────────────────────────────
router.get('/services', services.list.bind(services));
router.get('/services/:id', services.get.bind(services));
router.post(
  '/services',
  ensureAuthenticated,
  ensureRole('ADMIN'),
  validate(createServiceSchema),
  services.create.bind(services),
);
router.put(
  '/services/:id',
  ensureAuthenticated,
  ensureRole('ADMIN'),
  validate(updateServiceSchema),
  services.update.bind(services),
);
router.delete(
  '/services/:id',
  ensureAuthenticated,
  ensureRole('ADMIN'),
  services.remove.bind(services),
);

// ─── Professionals ───────────────────────────────────────────────────────────
router.get('/professionals', professionals.list.bind(professionals));
router.get('/professionals/available', professionals.findAvailable.bind(professionals));
router.get('/professionals/:id', professionals.get.bind(professionals));
router.put(
  '/professionals/me',
  ensureAuthenticated,
  ensureRole('PROFESSIONAL', 'ADMIN'),
  professionals.update.bind(professionals),
);
router.get('/professionals/:id/availabilities', professionals.getAvailabilities.bind(professionals));
router.post(
  '/professionals/me/availabilities',
  ensureAuthenticated,
  ensureRole('PROFESSIONAL', 'ADMIN'),
  validate(availabilitySchema),
  professionals.setAvailability.bind(professionals),
);

// ─── Appointments ─────────────────────────────────────────────────────────────
router.post(
  '/appointments',
  ensureAuthenticated,
  validate(createAppointmentSchema),
  appointments.create.bind(appointments),
);
router.get('/appointments', ensureAuthenticated, appointments.list.bind(appointments));
router.get(
  '/appointments/dashboard',
  ensureAuthenticated,
  ensureRole('ADMIN', 'PROFESSIONAL'),
  appointments.dashboard.bind(appointments),
);
router.get('/appointments/:id', ensureAuthenticated, appointments.get.bind(appointments));
router.patch('/appointments/:id/cancel', ensureAuthenticated, appointments.cancel.bind(appointments));
router.patch(
  '/appointments/:id/status',
  ensureAuthenticated,
  ensureRole('ADMIN', 'PROFESSIONAL'),
  appointments.updateStatus.bind(appointments),
);

// ─── Reviews ──────────────────────────────────────────────────────────────────
router.get('/reviews', reviews.list.bind(reviews));
router.post(
  '/appointments/:appointmentId/reviews',
  ensureAuthenticated,
  ensureRole('CLIENT'),
  validate(createReviewSchema),
  reviews.create.bind(reviews),
);

// ─── Notifications ────────────────────────────────────────────────────────────
router.get('/notifications', ensureAuthenticated, notifications.list.bind(notifications));
router.patch('/notifications/read-all', ensureAuthenticated, notifications.markAllAsRead.bind(notifications));
router.patch('/notifications/:id/read', ensureAuthenticated, notifications.markAsRead.bind(notifications));
router.delete('/notifications/:id', ensureAuthenticated, notifications.delete.bind(notifications));

// ─── Contact ──────────────────────────────────────────────────────────────────
router.post('/contact', validate(contactMessageSchema), contact.send.bind(contact));
router.get(
  '/contact',
  ensureAuthenticated,
  ensureRole('ADMIN'),
  contact.list.bind(contact),
);
router.patch(
  '/contact/:id/read',
  ensureAuthenticated,
  ensureRole('ADMIN'),
  contact.markAsRead.bind(contact),
);

export { router };
