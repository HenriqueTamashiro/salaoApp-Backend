import { IContactRepository } from '../../../domain/repositories/IContactRepository';
import { IMailProvider } from '../../../domain/services/IMailProvider';

interface SendContactRequest {
  name: string;
  email: string;
  subject?: string;
  message: string;
}

export class SendContactMessageUseCase {
  constructor(
    private contactRepository: IContactRepository,
    private mailProvider: IMailProvider,
  ) {}

  async execute(data: SendContactRequest) {
    const contactMessage = await this.contactRepository.create(data);

    // Forward to salon email
    await this.mailProvider.sendMail({
      to: process.env.SMTP_USER as string,
      subject: `[Contato] ${data.subject ?? 'Nova mensagem'} — ${data.name}`,
      html: `
        <h2>Nova mensagem de contato</h2>
        <p><strong>De:</strong> ${data.name} (${data.email})</p>
        <p><strong>Assunto:</strong> ${data.subject ?? '-'}</p>
        <hr/>
        <p>${data.message.replace(/\n/g, '<br/>')}</p>
      `,
    });

    // Auto-reply to sender
    await this.mailProvider.sendMail({
      to: { name: data.name, email: data.email },
      subject: `Recebemos sua mensagem — ${process.env.SALON_NAME}`,
      html: `
        <h2>Olá, ${data.name}! 👋</h2>
        <p>Recebemos sua mensagem e entraremos em contato o mais breve possível.</p>
        <p>Atenciosamente,<br/><strong>${process.env.SALON_NAME}</strong></p>
        <p>📍 ${process.env.SALON_ADDRESS} | 📞 ${process.env.SALON_PHONE}</p>
      `,
    });

    return contactMessage;
  }
}

export class ListContactMessagesUseCase {
  constructor(private contactRepository: IContactRepository) {}

  async execute(page = 1, limit = 20) {
    return this.contactRepository.findAll(page, limit);
  }
}
