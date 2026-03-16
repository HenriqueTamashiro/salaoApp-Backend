# 💈 Karoll Novo Estilo — Backend

Backend da aplicação **salaoAPP** (Expo/React Native), construído com **Node.js + Express + Prisma + PostgreSQL** seguindo os princípios **SOLID** e o padrão **Clean Architecture**.

---

## 🏗️ Arquitetura

```
src/
├── domain/                        # Regras de negócio puras (sem dependências externas)
│   ├── entities/                  # Tipos/interfaces das entidades
│   ├── repositories/              # Interfaces dos repositórios (contratos)
│   └── services/                  # Interfaces dos providers (hash, token, mail)
│
├── application/                   # Casos de uso (orquestração)
│   └── use-cases/
│       ├── auth/                  # Register, Login, RefreshToken, Profile
│       ├── appointments/          # CRUD agendamentos + reviews + dashboard
│       ├── services/              # CRUD serviços
│       ├── professionals/         # CRUD profissionais + disponibilidade
│       └── contact/               # Envio de mensagem de contato
│
├── infrastructure/                # Implementações concretas
│   ├── database/
│   │   ├── prisma/                # Schema, client, seed
│   │   └── repositories/         # Implementações Prisma dos repositórios
│   ├── providers/                 # JWT, Bcrypt, Nodemailer
│   └── http/
│       ├── controllers/           # Recebem Request/Response, delegam ao use-case
│       ├── middlewares/           # Auth, validate, errorHandler
│       └── routes/                # Todas as rotas da API
│
└── shared/                        # Utilitários transversais
    ├── errors/                    # AppError e subclasses
    ├── utils/                     # Logger (Winston)
    └── validators/                # Schemas Zod
```

### Princípios SOLID aplicados

| Princípio | Como foi aplicado |
|---|---|
| **S** — Single Responsibility | Cada use-case tem UMA responsabilidade; controllers só fazem HTTP |
| **O** — Open/Closed | Novos providers (ex: SendGrid) sem alterar use-cases |
| **L** — Liskov Substitution | `PrismaUsersRepository` pode ser trocado por qualquer `IUsersRepository` |
| **I** — Interface Segregation | Repositórios separados por entidade; providers com contratos mínimos |
| **D** — Dependency Inversion | Use-cases dependem de interfaces, não de implementações concretas |

---

## 🚀 Setup

### Pré-requisitos

- Node.js >= 18
- PostgreSQL >= 14

### Instalação

```bash
# 1. Instalar dependências
npm install

# 2. Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com suas credenciais

# 3. Criar banco e rodar migrations
npx prisma migrate dev --name init

# 4. Popular banco com dados iniciais
npm run prisma:seed

# 5. Iniciar em desenvolvimento
npm run dev
```

---

## 🔑 Credenciais padrão (seed)

| Perfil | E-mail | Senha |
|---|---|---|
| Admin | admin@karollnovoestilo.com.br | Admin@123 |
| Profissional | anacarolina@karollnovoestilo.com.br | Prof@123 |
| Cliente | cliente@example.com | Client@123 |

---

## 📡 Endpoints

### Auth
| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/api/auth/register` | Público | Cadastro de cliente |
| POST | `/api/auth/login` | Público | Login |
| POST | `/api/auth/refresh` | Público | Renovar tokens |
| GET | `/api/auth/profile` | Autenticado | Perfil do usuário |
| PUT | `/api/auth/profile` | Autenticado | Atualizar perfil |

### Serviços
| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/services` | Público | Listar serviços (`?category=HAIR&page=1`) |
| GET | `/api/services/:id` | Público | Detalhe do serviço |
| POST | `/api/services` | Admin | Criar serviço |
| PUT | `/api/services/:id` | Admin | Atualizar serviço |
| DELETE | `/api/services/:id` | Admin | Desativar serviço |

### Profissionais
| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/professionals` | Público | Listar profissionais |
| GET | `/api/professionals/available?serviceId=&date=` | Público | Disponíveis para serviço/data |
| GET | `/api/professionals/:id` | Público | Detalhe |
| PUT | `/api/professionals/me` | Profissional | Atualizar próprio perfil |
| GET | `/api/professionals/:id/availabilities` | Público | Horários do profissional |
| POST | `/api/professionals/me/availabilities` | Profissional | Definir disponibilidade |

### Agendamentos
| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/api/appointments` | Cliente | Criar agendamento |
| GET | `/api/appointments` | Autenticado | Listar (filtrado por role) |
| GET | `/api/appointments/dashboard` | Admin/Prof | Resumo do mês |
| GET | `/api/appointments/:id` | Autenticado | Detalhe |
| PATCH | `/api/appointments/:id/cancel` | Autenticado | Cancelar |
| PATCH | `/api/appointments/:id/status` | Admin/Prof | Alterar status |

### Avaliações
| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/reviews` | Público | Listar avaliações |
| POST | `/api/appointments/:appointmentId/reviews` | Cliente | Avaliar agendamento concluído |

### Notificações
| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/notifications` | Autenticado | Listar (`?unread=true`) |
| PATCH | `/api/notifications/read-all` | Autenticado | Marcar todas como lidas |
| PATCH | `/api/notifications/:id/read` | Autenticado | Marcar como lida |
| DELETE | `/api/notifications/:id` | Autenticado | Deletar |

### Contato
| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/api/contact` | Público | Enviar mensagem (envia e-mail) |
| GET | `/api/contact` | Admin | Listar mensagens |
| PATCH | `/api/contact/:id/read` | Admin | Marcar como lida |

---

## 📦 Tecnologias

- **Express** — HTTP server
- **Prisma** — ORM + migrations
- **PostgreSQL** — Banco de dados
- **JWT** — Autenticação stateless
- **Bcrypt** — Hash de senhas
- **Zod** — Validação de schemas
- **Nodemailer** — Envio de e-mails
- **Helmet + CORS + Rate Limit** — Segurança
- **Winston** — Logs estruturados
- **TypeScript** — Tipagem estática

---

## 🔐 Segurança

- Senhas armazenadas com bcrypt (salt 10)
- JWT com access token (7d) + refresh token (30d)
- Rate limiting: 100 req/15min geral; 10 tentativas/15min em auth
- Helmet para headers HTTP seguros
- Validação de entrada com Zod em todas as rotas
- Soft delete em usuários e serviços
