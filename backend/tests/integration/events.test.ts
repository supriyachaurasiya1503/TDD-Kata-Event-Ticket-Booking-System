import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { testPrisma, resetDatabase } from '../helpers/testDb.js';

describe('Events API', () => {
  const app = createApp();
  let adminToken: string;
  let userToken: string;
  let userId: string;

  const futureDate = (daysFromNow: number) =>
    new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
  const pastDate = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

  beforeAll(async () => {
    process.env.JWT_SECRET = 'converge-test-jwt-secret-key-2026-minimum-32-chars';
    await testPrisma.$connect();
  });

  beforeEach(async () => {
    await resetDatabase();
    const passwordHash = await bcrypt.hash('Password123!', 10);

    const admin = await testPrisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin@converge.test',
        passwordHash,
        role: 'ADMIN'
      }
    });
    const user = await testPrisma.user.create({
      data: {
        name: 'Regular User',
        email: 'user@converge.test',
        passwordHash,
        role: 'USER'
      }
    });
    userId = user.id;

    adminToken = jwt.sign(
      { sub: admin.id, email: admin.email, role: 'ADMIN' },
      process.env.JWT_SECRET!,
      { expiresIn: '1h' }
    );
    userToken = jwt.sign(
      { sub: user.id, email: user.email, role: 'USER' },
      process.env.JWT_SECRET!,
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    await resetDatabase();
    await testPrisma.$disconnect();
  });

  describe('POST /api/events', () => {
    it('allows admin to create a new event and stores integer minor units', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'NEON-2026',
          name: 'Neon Nights Music Festival',
          description: 'Electronic music under the stars',
          venue: 'Skyline Arena, Bengaluru',
          category: 'Concert',
          dateTime: futureDate(10),
          ticketPrice: 49.99,
          seatsAvailable: 250
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'NEON-2026',
        name: 'Neon Nights Music Festival',
        venue: 'Skyline Arena, Bengaluru',
        category: 'Concert',
        ticketPrice: 49.99,
        seatsAvailable: 250,
        totalCapacity: 250
      });

      const dbEvent = await testPrisma.event.findUnique({ where: { eventCode: 'NEON-2026' } });
      expect(dbEvent?.ticketPriceCents).toBe(4999);
    });

    it('rejects duplicate event codes with 409', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DUP-01',
          name: 'Event One',
          venue: 'Hall A',
          category: 'Conference',
          dateTime: futureDate(5),
          ticketPrice: 25,
          seatsAvailable: 100
        });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DUP-01',
          name: 'Event Two',
          venue: 'Hall B',
          category: 'Conference',
          dateTime: futureDate(6),
          ticketPrice: 30,
          seatsAvailable: 50
        });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_CODE_ALREADY_EXISTS');
    });

    it('rejects invalid payload and non-admin requests', async () => {
      const badPayload = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-01',
          name: 'Bad Event',
          venue: 'Hall A',
          category: 'Concert',
          dateTime: futureDate(5),
          ticketPrice: -10,
          seatsAvailable: 10
        });
      expect(badPayload.status).toBe(400);

      const nonAdmin = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'USER-01',
          name: 'User Event',
          venue: 'Hall A',
          category: 'Concert',
          dateTime: futureDate(5),
          ticketPrice: 10,
          seatsAvailable: 10
        });
      expect(nonAdmin.status).toBe(403);
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming non-deleted events sorted by dateTime ascending', async () => {
      await testPrisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-01',
            name: 'Past Event',
            venue: 'Old Hall',
            category: 'Workshop',
            dateTime: new Date(pastDate(2)),
            ticketPriceCents: 1000,
            seatsAvailable: 10,
            totalCapacity: 10
          },
          {
            eventCode: 'UP-LATER',
            name: 'Later Event',
            venue: 'Hall B',
            category: 'Concert',
            dateTime: new Date(futureDate(15)),
            ticketPriceCents: 3000,
            seatsAvailable: 50,
            totalCapacity: 50
          },
          {
            eventCode: 'UP-SOON',
            name: 'Soon Event',
            venue: 'Hall A',
            category: 'Conference',
            dateTime: new Date(futureDate(3)),
            ticketPriceCents: 2000,
            seatsAvailable: 40,
            totalCapacity: 40
          },
          {
            eventCode: 'DEL-01',
            name: 'Deleted Event',
            venue: 'Hall C',
            category: 'Sports',
            dateTime: new Date(futureDate(4)),
            ticketPriceCents: 1500,
            seatsAvailable: 20,
            totalCapacity: 20,
            deletedAt: new Date()
          }
        ]
      });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events[0].eventCode).toBe('UP-SOON');
      expect(res.body.events[1].eventCode).toBe('UP-LATER');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await testPrisma.event.createMany({
        data: [
          {
            eventCode: 'TECH-01',
            name: 'FutureTech Developers Conference',
            venue: 'Tech Park Convention Center',
            category: 'Conference',
            dateTime: new Date(futureDate(5)),
            ticketPriceCents: 12000,
            seatsAvailable: 100,
            totalCapacity: 100
          },
          {
            eventCode: 'MUSIC-01',
            name: 'Indie Music Live',
            venue: 'Downtown Amphitheatre',
            category: 'Concert',
            dateTime: new Date(futureDate(12)),
            ticketPriceCents: 4500,
            seatsAvailable: 200,
            totalCapacity: 200
          },
          {
            eventCode: 'SPORTS-01',
            name: 'National Basketball Championship',
            venue: 'Metro Indoor Stadium',
            category: 'Sports',
            dateTime: new Date(futureDate(20)),
            ticketPriceCents: 8000,
            seatsAvailable: 300,
            totalCapacity: 300
          }
        ]
      });
    });

    it('filters by name, venue, category, date range, and price range (case-insensitive)', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=futuretech')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('TECH-01');

      const byVenue = await request(app)
        .get('/api/events/search?venue=amphitheatre')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.body.events).toHaveLength(1);
      expect(byVenue.body.events[0].eventCode).toBe('MUSIC-01');

      const byCategoryAndPrice = await request(app)
        .get('/api/events/search?category=Sports&minPrice=50&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategoryAndPrice.body.events).toHaveLength(1);
      expect(byCategoryAndPrice.body.events[0].eventCode).toBe('SPORTS-01');

      const byDateRange = await request(app)
        .get(`/api/events/search?startDate=${futureDate(10)}&endDate=${futureDate(15)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.body.events).toHaveLength(1);
      expect(byDateRange.body.events[0].eventCode).toBe('MUSIC-01');

      const noMatch = await request(app)
        .get('/api/events/search?name=NonExistentXYZ')
        .set('Authorization', `Bearer ${userToken}`);
      expect(noMatch.status).toBe(200);
      expect(noMatch.body.events).toEqual([]);
    });

    it('rejects inconsistent date ranges and price ranges with 400', async () => {
      const badDateRange = await request(app)
        .get(`/api/events/search?startDate=${futureDate(10)}&endDate=${futureDate(5)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(badDateRange.status).toBe(400);

      const badPriceRange = await request(app)
        .get('/api/events/search?minPrice=100&maxPrice=50')
        .set('Authorization', `Bearer ${userToken}`);
      expect(badPriceRange.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('updates event details, allows keeping own eventCode, and rejects colliding eventCode', async () => {
      const eventA = await testPrisma.event.create({
        data: {
          eventCode: 'EVT-A',
          name: 'Event A',
          venue: 'Venue A',
          category: 'Theatre',
          dateTime: new Date(futureDate(7)),
          ticketPriceCents: 3500,
          seatsAvailable: 60,
          totalCapacity: 60
        }
      });
      await testPrisma.event.create({
        data: {
          eventCode: 'EVT-B',
          name: 'Event B',
          venue: 'Venue B',
          category: 'Theatre',
          dateTime: new Date(futureDate(8)),
          ticketPriceCents: 4000,
          seatsAvailable: 60,
          totalCapacity: 60
        }
      });

      // Keep own eventCode
      const keepRes = await request(app)
        .put(`/api/events/${eventA.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-A',
          name: 'Event A Updated',
          ticketPrice: 42.5
        });
      expect(keepRes.status).toBe(200);
      expect(keepRes.body.event.name).toBe('Event A Updated');
      expect(keepRes.body.event.ticketPrice).toBe(42.5);

      // Collide with EVT-B
      const collideRes = await request(app)
        .put(`/api/events/${eventA.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-B' });
      expect(collideRes.status).toBe(409);
      expect(collideRes.body.error.code).toBe('EVENT_CODE_ALREADY_EXISTS');
    });

    it('soft-deletes an event while preserving booking history', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'DEL-HIST',
          name: 'Event With Booking',
          venue: 'Main Stage',
          category: 'Festival',
          dateTime: new Date(futureDate(9)),
          ticketPriceCents: 5000,
          seatsAvailable: 98,
          totalCapacity: 100
        }
      });

      const booking = await testPrisma.booking.create({
        data: {
          userId,
          eventId: event.id,
          tickets: 2,
          ticketPriceAtBookingCents: 5000,
          totalPriceCents: 10000,
          status: 'CONFIRMED'
        }
      });

      const delRes = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      // Not in active listings
      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listRes.body.events).toHaveLength(0);

      // Booking history preserved
      const preservedBooking = await testPrisma.booking.findUnique({ where: { id: booking.id } });
      expect(preservedBooking).not.toBeNull();
      expect(preservedBooking?.totalPriceCents).toBe(10000);
    });
  });
});
