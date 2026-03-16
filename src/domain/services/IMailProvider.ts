export interface SendMailDTO {
  to: string | { name: string; email: string };
  subject: string;
  html: string;
}

export interface IMailProvider {
  sendMail(data: SendMailDTO): Promise<void>;
}
