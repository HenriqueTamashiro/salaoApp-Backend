import { PrismaClient, ServiceCategory } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed...');

  // Admin
  const adminHash = await bcrypt.hash('Admin@123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@karollnovoestilo.com.br' },
    update: {},
    create: {
      name: 'Administrador',
      email: 'admin@karollnovoestilo.com.br',
      passwordHash: adminHash,
      role: 'ADMIN',
      phone: '(11) 98989-4471',
    },
  });

  // Professional user
  const profHash = await bcrypt.hash('Prof@123', 10);
  const profUser = await prisma.user.upsert({
    where: { email: 'anacarolina@karollnovoestilo.com.br' },
    update: {},
    create: {
      name: 'Ana Carolina',
      email: 'anacarolina@karollnovoestilo.com.br',
      passwordHash: profHash,
      role: 'PROFESSIONAL',
      phone: '(11) 91234-5678',
    },
  });

  const professional = await prisma.professional.upsert({
    where: { userId: profUser.id },
    update: {},
    create: {
      userId: profUser.id,
      bio: 'Cabeleireira profissional com mais de 10 anos de experiência.',
      specialties: ['Corte', 'Coloração', 'Tratamentos'],
      isAvailable: true,
    },
  });

  // Availabilities: Terça a Domingo (1-6), exceto Segunda (0)
  const availabilities = [
    { dayOfWeek: 2, startTime: '09:00', endTime: '19:00' }, // Terça
    { dayOfWeek: 3, startTime: '09:00', endTime: '19:00' }, // Quarta
    { dayOfWeek: 4, startTime: '09:00', endTime: '19:00' }, // Quinta
    { dayOfWeek: 5, startTime: '09:00', endTime: '19:00' }, // Sexta
    { dayOfWeek: 6, startTime: '09:00', endTime: '19:00' }, // Sábado
    { dayOfWeek: 0, startTime: '10:00', endTime: '17:00' }, // Domingo
  ];

  for (const av of availabilities) {
    await prisma.availability.upsert({
      where: { professionalId_dayOfWeek: { professionalId: professional.id, dayOfWeek: av.dayOfWeek } },
      update: {},
      create: { professionalId: professional.id, ...av },
    });
  }

  // Services
  const servicesData = [
    {
      title: 'Corte de Cabelo Feminino',
      description: 'Inclui consulta, lavagem, corte e escova para estilização.',
      price: 45.0,
      durationMin: 45,
      category: ServiceCategory.HAIR,
      imageUrl: 'https://images.pexels.com/photos/3993320/pexels-photo-3993320.jpeg',
    },
    {
      title: 'Corte de Cabelo Masculino',
      description: 'Corte clássico com estilo e acabamento profissional.',
      price: 30.0,
      durationMin: 30,
      category: ServiceCategory.HAIR,
      imageUrl: 'https://images.pexels.com/photos/3998417/pexels-photo-3998417.jpeg',
    },
    {
      title: 'Coloração',
      description: 'Processo de coloração completo com produtos profissionais.',
      price: 85.0,
      durationMin: 90,
      category: ServiceCategory.HAIR,
      imageUrl: 'https://images.pexels.com/photos/3993123/pexels-photo-3993123.jpeg',
    },
    {
      title: 'Manicure',
      description: 'Modelagem de unhas, cuidados com cutículas, massagem nas mãos e polimento.',
      price: 35.0,
      durationMin: 45,
      category: ServiceCategory.NAILS,
      imageUrl: 'https://images.pexels.com/photos/939836/pexels-photo-939836.jpeg',
    },
    {
      title: 'Pedicure',
      description: 'Tratamento completo de spa para os pés.',
      price: 55.0,
      durationMin: 60,
      category: ServiceCategory.NAILS,
      imageUrl: 'https://images.pexels.com/photos/3997385/pexels-photo-3997385.jpeg',
    },
    {
      title: 'Hidratação Facial',
      description: 'Tratamento de limpeza profunda e hidratação para todos os tipos de pele.',
      price: 70.0,
      durationMin: 60,
      category: ServiceCategory.FACE,
      imageUrl: 'https://images.pexels.com/photos/3985329/pexels-photo-3985329.jpeg',
    },
  ];

  const createdServices: string[] = [];
  for (const svc of servicesData) {
    const service = await prisma.service.upsert({
      where: { id: svc.title }, // workaround: use title as lookup (não existe unique, mas evita duplicatas no seed)
      update: {},
      create: svc,
    }).catch(async () => {
      const existing = await prisma.service.findFirst({ where: { title: svc.title } });
      return existing!;
    });
    createdServices.push(service.id);
  }

  // Link professional to all services
  for (const serviceId of createdServices) {
    await prisma.professionalService.upsert({
      where: { professionalId_serviceId: { professionalId: professional.id, serviceId } },
      update: {},
      create: { professionalId: professional.id, serviceId },
    });
  }

  // Sample client
  const clientHash = await bcrypt.hash('Client@123', 10);
  const clientUser = await prisma.user.upsert({
    where: { email: 'cliente@example.com' },
    update: {},
    create: {
      name: 'Jennifer Lawrence',
      email: 'cliente@example.com',
      passwordHash: clientHash,
      role: 'CLIENT',
      phone: '(11) 99999-0000',
    },
  });

  await prisma.client.upsert({
    where: { userId: clientUser.id },
    update: {},
    create: { userId: clientUser.id },
  });

  console.log('✅ Seed concluído!');
  console.log(`\n📋 Credenciais de acesso:`);
  console.log(`   Admin:        admin@karollnovoestilo.com.br / Admin@123`);
  console.log(`   Profissional: anacarolina@karollnovoestilo.com.br / Prof@123`);
  console.log(`   Cliente:      cliente@example.com / Client@123`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
