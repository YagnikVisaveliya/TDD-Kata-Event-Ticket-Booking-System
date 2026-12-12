import 'dotenv/config';
import bcrypt from 'bcrypt';
import { prisma } from '../src/config/prisma.js';

async function main() {
  const adminEmail = 'admin@eventpulse.com';
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash('Admin@1234', 10);
    await prisma.user.create({
      data: {
        name: 'EventPulse Admin',
        email: adminEmail,
        password: hashedPassword,
        role: 'ADMIN',
      },
    });
    console.log('Seeded admin user:', adminEmail);
  }

  const sampleEvents = [
    {
      eventCode: 'EVT-2027-01',
      name: 'Neon Symphony World Tour',
      venue: 'Madison Square Arena, NY',
      category: 'concert',
      dateTime: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      ticketPrice: 129.0,
      seatsAvailable: 120,
    },
    {
      eventCode: 'EVT-2027-02',
      name: 'Global AI & Cloud Summit',
      venue: 'Moscone Center, SF',
      category: 'conference',
      dateTime: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
      ticketPrice: 249.0,
      seatsAvailable: 85,
    },
    {
      eventCode: 'EVT-2027-03',
      name: 'Championship Finals Night',
      venue: 'Wembley Stadium, London',
      category: 'sports',
      dateTime: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      ticketPrice: 89.5,
      seatsAvailable: 250,
    },
    {
      eventCode: 'EVT-2027-04',
      name: 'Midnight Opera: The Phantom',
      venue: 'Royal Theatre, Chicago',
      category: 'theatre',
      dateTime: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      ticketPrice: 75.0,
      seatsAvailable: 0,
    },
  ];

  for (const evt of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: evt.eventCode },
      update: {},
      create: evt,
    });
  }
  console.log('Seeded sample upcoming events.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
