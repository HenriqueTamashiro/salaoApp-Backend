import { PrismaClient, ServiceCategory } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const defaultAvailabilities = [
  { dayOfWeek: 1, startTime: '09:00', endTime: '18:00' },
  { dayOfWeek: 2, startTime: '09:00', endTime: '18:00' },
  { dayOfWeek: 3, startTime: '09:00', endTime: '18:00' },
  { dayOfWeek: 4, startTime: '09:00', endTime: '18:00' },
  { dayOfWeek: 5, startTime: '09:00', endTime: '18:00' },
];

const professionalsSeed = [
  {
    name: 'Ana Carolina',
    email: 'anacarolina@karollnovoestilo.com.br',
    password: 'Prof@123',
    phone: '(11) 91234-5678',
    bio: 'Especialista em cortes femininos e coloracao.',
    specialties: ['Corte Feminino', 'Coloracao', 'Escova'],
    serviceMatchers: ['Corte Feminino', 'Coloracao'],
  },
  {
    name: 'Carlos Eduardo',
    email: 'carloseduardo@karollnovoestilo.com.br',
    password: 'Prof@123',
    phone: '(11) 92345-6789',
    bio: 'Barbeiro e especialista em cortes masculinos.',
    specialties: ['Corte Masculino', 'Barba', 'Acabamento'],
    serviceMatchers: ['Corte Masculino'],
  },
  {
    name: 'Beatriz Lima',
    email: 'beatrizlima@karollnovoestilo.com.br',
    password: 'Prof@123',
    phone: '(11) 93456-7890',
    bio: 'Especialista em manicure e cuidados com as unhas.',
    specialties: ['Manicure', 'Pedicure', 'Spa dos Pes'],
    serviceMatchers: ['Manicure', 'Pedicure'],
  },
  {
    name: 'Camila Rocha',
    email: 'camilarocha@karollnovoestilo.com.br',
    password: 'Prof@123',
    phone: '(11) 94567-8901',
    bio: 'Esteticista focada em limpeza e hidratacao facial.',
    specialties: ['Hidratacao Facial', 'Limpeza de Pele'],
    serviceMatchers: ['Hidratacao Facial'],
  },
];

const servicesData = [
  {
    title: 'Corte Feminino',
    description: 'Inclui consulta, lavagem, corte e finalizacao.',
    price: 45.0,
    durationMin: 30,
    category: ServiceCategory.HAIR,
    imageUrl: 'https://images.pexels.com/photos/3993320/pexels-photo-3993320.jpeg',
  },
  {
    title: 'Corte Masculino',
    description: 'Corte classico com acabamento profissional.',
    price: 30.0,
    durationMin: 30,
    category: ServiceCategory.HAIR,
    imageUrl: 'https://images.pexels.com/photos/3998417/pexels-photo-3998417.jpeg',
  },
  {
    title: 'Coloracao',
    description: 'Processo completo de coloracao com produtos profissionais.',
    price: 85.0,
    durationMin: 90,
    category: ServiceCategory.HAIR,
    imageUrl: 'https://images.pexels.com/photos/3993123/pexels-photo-3993123.jpeg',
  },
  {
    title: 'Manicure',
    description: 'Modelagem de unhas e cuidados com cuticulas.',
    price: 35.0,
    durationMin: 45,
    category: ServiceCategory.NAILS,
    imageUrl: 'https://images.pexels.com/photos/939836/pexels-photo-939836.jpeg',
  },
  {
    title: 'Pedicure',
    description: 'Tratamento completo de spa para os pes.',
    price: 55.0,
    durationMin: 60,
    category: ServiceCategory.NAILS,
    imageUrl: 'https://images.pexels.com/photos/3997385/pexels-photo-3997385.jpeg',
  },
  {
    title: 'Hidratacao Facial',
    description: 'Tratamento de limpeza profunda e hidratacao para todos os tipos de pele.',
    price: 70.0,
    durationMin: 60,
    category: ServiceCategory.FACE,
    imageUrl: 'https://images.pexels.com/photos/3985329/pexels-photo-3985329.jpeg',
  },
];

async function upsertProfessional(professionalSeed: (typeof professionalsSeed)[number]) {
  const passwordHash = await bcrypt.hash(professionalSeed.password, 10);
  const user = await prisma.user.upsert({
    where: { email: professionalSeed.email },
    update: {
      name: professionalSeed.name,
      phone: professionalSeed.phone,
      role: 'PROFESSIONAL',
      passwordHash,
    },
    create: {
      name: professionalSeed.name,
      email: professionalSeed.email,
      passwordHash,
      role: 'PROFESSIONAL',
      phone: professionalSeed.phone,
    },
  });

  const professional = await prisma.professional.upsert({
    where: { userId: user.id },
    update: {
      bio: professionalSeed.bio,
      specialties: professionalSeed.specialties,
      isAvailable: true,
    },
    create: {
      userId: user.id,
      bio: professionalSeed.bio,
      specialties: professionalSeed.specialties,
      isAvailable: true,
    },
  });

  for (const availability of defaultAvailabilities) {
    await prisma.availability.upsert({
      where: {
        professionalId_dayOfWeek: {
          professionalId: professional.id,
          dayOfWeek: availability.dayOfWeek,
        },
      },
      update: {
        startTime: availability.startTime,
        endTime: availability.endTime,
        isActive: true,
      },
      create: {
        professionalId: professional.id,
        ...availability,
      },
    });
  }

  return professional;
}

async function main() {
  console.log('Iniciando seed...');

  const adminHash = await bcrypt.hash('Admin@123', 10);
  await prisma.user.upsert({
    where: { email: 'admin@karollnovoestilo.com.br' },
    update: {
      name: 'Administrador',
      phone: '(11) 98989-4471',
      role: 'ADMIN',
      passwordHash: adminHash,
    },
    create: {
      name: 'Administrador',
      email: 'admin@karollnovoestilo.com.br',
      passwordHash: adminHash,
      role: 'ADMIN',
      phone: '(11) 98989-4471',
    },
  });

  const professionals = await Promise.all(professionalsSeed.map(upsertProfessional));

  const services = [];
  for (const serviceData of servicesData) {
    const existing = await prisma.service.findFirst({ where: { title: serviceData.title } });
    const service = existing
      ? await prisma.service.update({
          where: { id: existing.id },
          data: serviceData,
        })
      : await prisma.service.create({ data: serviceData });

    services.push(service);
  }

  await prisma.professionalService.deleteMany({
    where: {
      professionalId: {
        in: professionals.map((professional) => professional.id),
      },
    },
  });

  for (const professionalSeed of professionalsSeed) {
    const linkedProfessional = await prisma.professional.findFirst({
      where: {
        user: { email: professionalSeed.email },
      },
    });

    if (!linkedProfessional) continue;

    const matchedServices = services.filter((service) =>
      professionalSeed.serviceMatchers.some((matcher) => service.title.toLowerCase().includes(matcher.toLowerCase()))
    );

    for (const service of matchedServices) {
      await prisma.professionalService.upsert({
        where: {
          professionalId_serviceId: {
            professionalId: linkedProfessional.id,
            serviceId: service.id,
          },
        },
        update: {},
        create: {
          professionalId: linkedProfessional.id,
          serviceId: service.id,
        },
      });
    }
  }

  const clientHash = await bcrypt.hash('Client@123', 10);
  const clientUser = await prisma.user.upsert({
    where: { email: 'cliente@example.com' },
    update: {
      name: 'Jennifer Lawrence',
      phone: '(11) 99999-0000',
      role: 'CLIENT',
      passwordHash: clientHash,
    },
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

  console.log('Seed concluido!');
  console.log('\nCredenciais de acesso:');
  console.log('  Admin:        admin@karollnovoestilo.com.br / Admin@123');
  console.log('  Profissional: anacarolina@karollnovoestilo.com.br / Prof@123');
  console.log('  Profissional: carloseduardo@karollnovoestilo.com.br / Prof@123');
  console.log('  Profissional: beatrizlima@karollnovoestilo.com.br / Prof@123');
  console.log('  Profissional: camilarocha@karollnovoestilo.com.br / Prof@123');
  console.log('  Cliente:      cliente@example.com / Client@123');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
