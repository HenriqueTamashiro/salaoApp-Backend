import 'dotenv/config';
import { app } from './infrastructure/http/app';
import { prisma } from './infrastructure/database/prisma/client';
import { logger } from './shared/utils/logger';

const PORT = process.env.PORT ?? 3333;

async function bootstrap() {
  try {
    await prisma.$connect();
    logger.info('✅ Banco de dados conectado');

    app.listen(PORT, () => {
      logger.info(`🚀 Servidor rodando em http://localhost:${PORT}`);
      logger.info(`💈 ${process.env.SALON_NAME ?? 'Salão'} — Backend iniciado`);
      logger.info(`📋 Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    logger.error('❌ Falha ao iniciar o servidor:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

process.on('SIGINT', async () => {
  logger.info('Encerrando servidor...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

bootstrap();
