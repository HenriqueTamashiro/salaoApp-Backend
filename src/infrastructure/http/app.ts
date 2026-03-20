import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { router } from './routes';
import { errorHandler } from './middlewares/error.middleware';

export const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN ?? '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  skip: (req) => req.method === 'GET' && req.path === '/api/professionals/available',
  message: {
    status: 'error',
    message: 'Muitas requisicoes. Tente novamente em alguns minutos.',
  },
});

const availabilityLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Muitas consultas de disponibilidade. Aguarde um instante e tente novamente.',
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    status: 'error',
    message: 'Muitas tentativas de autenticacao. Aguarde 15 minutos.',
  },
});

app.use(limiter);
app.use('/api/professionals/available', availabilityLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.get('/health', (_req, res) =>
  res.json({
    status: 'ok',
    salon: process.env.SALON_NAME,
    timestamp: new Date().toISOString(),
  }),
);

app.use('/api', router);

app.use((_req, res) => res.status(404).json({ status: 'error', message: 'Rota nao encontrada' }));

app.use(errorHandler);
