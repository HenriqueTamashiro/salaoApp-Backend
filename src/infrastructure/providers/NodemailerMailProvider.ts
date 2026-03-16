import nodemailer from 'nodemailer';
import { IMailProvider, SendMailDTO } from '../../../domain/services/IMailProvider';
import { logger } from '../../../shared/utils/logger';

export class NodemailerMailProvider implements IMailProvider {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  async sendMail({ to, subject, html }: SendMailDTO): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: process.env.SMTP_FROM,
        to: typeof to === 'string' ? to : `${to.name} <${to.email}>`,
        subject,
        html,
      });
    } catch (err) {
      logger.error('Erro ao enviar e-mail:', err);
    }
  }
}
