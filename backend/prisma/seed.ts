import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function daysFromNow(days: number, hour = 19): Date {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hour, 0, 0, 0);
  return date;
}

async function main() {
  console.log('[seed] Seeding Converge database...');

  const adminPasswordHash = await bcrypt.hash('Admin@Converge2026', 10);
  const userPasswordHash = await bcrypt.hash('Customer@Converge2026', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@converge.app' },
    update: {},
    create: {
      name: 'Converge Admin',
      email: 'admin@converge.app',
      passwordHash: adminPasswordHash,
      role: 'ADMIN'
    }
  });

  const customer = await prisma.user.upsert({
    where: { email: 'alex@converge.app' },
    update: {},
    create: {
      name: 'Alex Rivera',
      email: 'alex@converge.app',
      passwordHash: userPasswordHash,
      role: 'USER'
    }
  });

  const events = [
    {
      eventCode: 'NEON-2026',
      name: 'Neon Nights Music Festival',
      description:
        'An immersive evening of electronic, synthwave, and indie-pop headliners with synchronized laser visuals.',
      venue: 'Skyline Amphitheatre, Bengaluru',
      category: 'Concert',
      dateTime: daysFromNow(14, 18),
      ticketPriceCents: 4999,
      seatsAvailable: 120,
      totalCapacity: 200,
      imageUrl:
        'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80'
    },
    {
      eventCode: 'FTECH-2026',
      name: 'FutureTech Developers Conference',
      description:
        'Two-track engineering summit covering distributed systems, AI tooling, TypeScript architecture, and cloud-native resilience.',
      venue: 'Grand Horizon Convention Center, Hyderabad',
      category: 'Conference',
      dateTime: daysFromNow(21, 9),
      ticketPriceCents: 12900,
      seatsAvailable: 85,
      totalCapacity: 150,
      imageUrl:
        'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80'
    },
    {
      eventCode: 'HOOPS-2026',
      name: 'National Basketball Championship',
      description:
        'Championship finals under the arena lights featuring top national contenders in a high-stakes showdown.',
      venue: 'Metro Indoor Arena, Mumbai',
      category: 'Sports',
      dateTime: daysFromNow(9, 19),
      ticketPriceCents: 7500,
      seatsAvailable: 42,
      totalCapacity: 300,
      imageUrl:
        'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=1200&q=80'
    },
    {
      eventCode: 'MIDNIGHT-2026',
      name: 'The Midnight Theatre',
      description:
        'A gripping contemporary stage drama blending live chamber strings with atmospheric lighting.',
      venue: 'Royal Opera House, Delhi',
      category: 'Theatre',
      dateTime: daysFromNow(18, 20),
      ticketPriceCents: 6000,
      seatsAvailable: 0,
      totalCapacity: 120,
      imageUrl:
        'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1200&q=80'
    },
    {
      eventCode: 'UXCRAFT-2026',
      name: 'Creative Design Workshop',
      description:
        'Hands-on product design and design-systems intensive led by principal designers.',
      venue: 'Studio Loft 42, Pune',
      category: 'Workshop',
      dateTime: daysFromNow(7, 10),
      ticketPriceCents: 3500,
      seatsAvailable: 18,
      totalCapacity: 30,
      imageUrl:
        'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80'
    },
    {
      eventCode: 'INDIE-2026',
      name: 'Indie Music Live',
      description:
        'Acoustic sets and sunset sessions from five rising independent bands.',
      venue: 'Courtyard Gardens, Chennai',
      category: 'Concert',
      dateTime: daysFromNow(28, 17),
      ticketPriceCents: 2999,
      seatsAvailable: 95,
      totalCapacity: 140,
      imageUrl:
        'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=80'
    },
    {
      eventCode: 'STARTUP-2026',
      name: 'Startup Innovation Summit',
      description:
        'Founders, product leaders, and investors sharing lessons on zero-to-one execution.',
      venue: 'Innovation Hub, Bengaluru',
      category: 'Conference',
      dateTime: daysFromNow(35, 9),
      ticketPriceCents: 8900,
      seatsAvailable: 110,
      totalCapacity: 180,
      imageUrl:
        'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80'
    },
    {
      eventCode: 'FLAVOR-2026',
      name: 'Food and Culture Festival',
      description:
        'Artisanal street food, culinary masterclasses, and live folk performances all weekend.',
      venue: 'Riverfront Promenade, Ahmedabad',
      category: 'Festival',
      dateTime: daysFromNow(12, 12),
      ticketPriceCents: 1999,
      seatsAvailable: 240,
      totalCapacity: 400,
      imageUrl:
        'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1200&q=80'
    },
    {
      eventCode: 'ARCHIVE-PAST',
      name: 'Winter Classical Gala (Past)',
      description: 'Archived past event included for server-side booking and listing validation.',
      venue: 'Symphony Hall, Kolkata',
      category: 'Concert',
      dateTime: daysFromNow(-5, 19),
      ticketPriceCents: 4000,
      seatsAvailable: 25,
      totalCapacity: 100,
      imageUrl:
        'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80'
    }
  ];

  for (const evt of events) {
    await prisma.event.upsert({
      where: { eventCode: evt.eventCode },
      update: evt,
      create: evt
    });
  }

  // Create one sample confirmed booking for the demo customer if none exists
  const existingBookings = await prisma.booking.count({ where: { userId: customer.id } });
  if (existingBookings === 0) {
    const sampleEvent = await prisma.event.findUnique({ where: { eventCode: 'NEON-2026' } });
    if (sampleEvent && sampleEvent.seatsAvailable >= 2) {
      await prisma.$transaction([
        prisma.event.update({
          where: { id: sampleEvent.id },
          data: { seatsAvailable: { decrement: 2 } }
        }),
        prisma.booking.create({
          data: {
            userId: customer.id,
            eventId: sampleEvent.id,
            tickets: 2,
            ticketPriceAtBookingCents: sampleEvent.ticketPriceCents,
            totalPriceCents: sampleEvent.ticketPriceCents * 2,
            status: 'CONFIRMED'
          }
        })
      ]);
    }
  }

  console.log(`[seed] Seeded admin (${admin.email}), customer (${customer.email}), and ${events.length} events.`);
}

main()
  .catch((e) => {
    console.error('[seed] Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
