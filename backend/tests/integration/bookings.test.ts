import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { testPrisma, resetDatabase } from '../helpers/testDb.js';

describe('Bookings, Inventory & Cancellation API', () => {
  const app = createApp();
  let adminToken: string;
  let user1Token: string;
  let user2Token: string;
  let user1Id: string;
  let user2Id: string;

  const futureDate = (daysFromNow: number) =>
    new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  const pastDate = (minutesAgo: number) => new Date(Date.now() - minutesAgo * 60 * 1000);

  beforeAll(async () => {
    process.env.JWT_SECRET = 'converge-test-jwt-secret-key-2026-minimum-32-chars';
    await testPrisma.$connect();
  });

  beforeEach(async () => {
    await resetDatabase();
    const passwordHash = await bcrypt.hash('Password123!', 10);

    const admin = await testPrisma.user.create({
      data: { name: 'Admin', email: 'admin@converge.test', passwordHash, role: 'ADMIN' }
    });
    const user1 = await testPrisma.user.create({
      data: { name: 'User One', email: 'user1@converge.test', passwordHash, role: 'USER' }
    });
    const user2 = await testPrisma.user.create({
      data: { name: 'User Two', email: 'user2@converge.test', passwordHash, role: 'USER' }
    });

    user1Id = user1.id;
    user2Id = user2.id;

    adminToken = jwt.sign(
      { sub: admin.id, email: admin.email, role: 'ADMIN' },
      process.env.JWT_SECRET!,
      { expiresIn: '1h' }
    );
    user1Token = jwt.sign(
      { sub: user1.id, email: user1.email, role: 'USER' },
      process.env.JWT_SECRET!,
      { expiresIn: '1h' }
    );
    user2Token = jwt.sign(
      { sub: user2.id, email: user2.email, role: 'USER' },
      process.env.JWT_SECRET!,
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    await resetDatabase();
    await testPrisma.$disconnect();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates authoritative total, decrements seats, and preserves historical price', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'BOOK-01',
          name: 'Symphony Night',
          venue: 'Grand Hall',
          category: 'Concert',
          dateTime: futureDate(10),
          ticketPriceCents: 4550,
          seatsAvailable: 10,
          totalCapacity: 10
        }
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        eventId: event.id,
        userId: user1Id,
        tickets: 3,
        ticketPriceAtBooking: 45.5,
        totalPrice: 136.5,
        status: 'CONFIRMED'
      });

      const updatedEvent = await testPrisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(7);

      // Admin updates ticket price later; historical booking total must remain unchanged
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 99.0 });

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(myBookings.status).toBe(200);
      expect(myBookings.body.bookings[0].ticketPriceAtBooking).toBe(45.5);
      expect(myBookings.body.bookings[0].totalPrice).toBe(136.5);
    });

    it('rejects invalid ticket counts (0, negative, decimal, missing) without changing seats', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'BOOK-VAL',
          name: 'Validation Event',
          venue: 'Hall',
          category: 'Workshop',
          dateTime: futureDate(5),
          ticketPriceCents: 2000,
          seatsAvailable: 10,
          totalCapacity: 10
        }
      });

      for (const payload of [{ tickets: 0 }, { tickets: -2 }, { tickets: 1.5 }, {}]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${user1Token}`)
          .send(payload);
        expect(res.status).toBe(400);
      }

      const dbEvent = await testPrisma.event.findUnique({ where: { id: event.id } });
      expect(dbEvent?.seatsAvailable).toBe(10);
    });

    it('rejects booking when seats are insufficient or event is past', async () => {
      const lowSeatsEvent = await testPrisma.event.create({
        data: {
          eventCode: 'LOW-01',
          name: 'Low Seats',
          venue: 'Room 1',
          category: 'Workshop',
          dateTime: futureDate(4),
          ticketPriceCents: 1000,
          seatsAvailable: 2,
          totalCapacity: 10
        }
      });

      const insufficientRes = await request(app)
        .post(`/api/events/${lowSeatsEvent.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 3 });
      expect(insufficientRes.status).toBe(409);
      expect(insufficientRes.body.error.code).toBe('INSUFFICIENT_SEATS');

      const pastEvent = await testPrisma.event.create({
        data: {
          eventCode: 'PAST-BOOK',
          name: 'Past Show',
          venue: 'Room 2',
          category: 'Theatre',
          dateTime: pastDate(5),
          ticketPriceCents: 1000,
          seatsAvailable: 10,
          totalCapacity: 10
        }
      });

      const pastRes = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 1 });
      expect(pastRes.status).toBe(409);
      expect(pastRes.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });

    it('prevents concurrent overselling when multiple requests compete for last seats', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'RACE-01',
          name: 'High Demand Concert',
          venue: 'Arena',
          category: 'Concert',
          dateTime: futureDate(8),
          ticketPriceCents: 5000,
          seatsAvailable: 5,
          totalCapacity: 5
        }
      });

      // 6 concurrent requests each trying to book 2 tickets (12 requested, only 5 available)
      const requests = Array.from({ length: 6 }, (_, idx) =>
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${idx % 2 === 0 ? user1Token : user2Token}`)
          .send({ tickets: 2 })
      );

      const responses = await Promise.all(requests);
      const successes = responses.filter((r) => r.status === 201);
      const conflicts = responses.filter((r) => r.status === 409);

      expect(successes.length).toBe(2);
      expect(conflicts.length).toBe(4);

      const dbEvent = await testPrisma.event.findUnique({ where: { id: event.id } });
      expect(dbEvent?.seatsAvailable).toBe(1);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to atomically add seats and rejects non-admin or invalid seat counts', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'SEATS-01',
          name: 'Expandable Event',
          venue: 'Expo Center',
          category: 'Conference',
          dateTime: futureDate(10),
          ticketPriceCents: 3000,
          seatsAvailable: 10,
          totalCapacity: 50
        }
      });

      const forbidden = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ seats: 25 });
      expect(forbidden.status).toBe(403);

      const invalid = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: -5 });
      expect(invalid.status).toBe(400);

      const ok = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 25 });
      expect(ok.status).toBe(200);
      expect(ok.body.event.seatsAvailable).toBe(35);
      expect(ok.body.event.totalCapacity).toBe(75);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('isolates bookings per user and prevents cancelling another user booking', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'OWN-01',
          name: 'Ownership Test Event',
          venue: 'Studio',
          category: 'Workshop',
          dateTime: futureDate(7),
          ticketPriceCents: 2500,
          seatsAvailable: 20,
          totalCapacity: 20
        }
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id;

      const user2Bookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user2Token}`);
      expect(user2Bookings.status).toBe(200);
      expect(user2Bookings.body.bookings).toHaveLength(0);

      const otherCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user2Token}`);
      expect(otherCancel.status).toBe(403);
    });

    it('cancels booking, restores seats once, and blocks double/concurrent cancellation', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'CANC-01',
          name: 'Cancel Race Event',
          venue: 'Arena',
          category: 'Sports',
          dateTime: futureDate(12),
          ticketPriceCents: 4000,
          seatsAvailable: 20,
          totalCapacity: 20
        }
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 5 });
      const bookingId = bookRes.body.booking.id;

      // Concurrent cancellation attempts
      const [c1, c2, c3] = await Promise.all([
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${user1Token}`),
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${user1Token}`),
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${user1Token}`)
      ]);

      const statuses = [c1.status, c2.status, c3.status].sort();
      expect(statuses).toEqual([200, 409, 409]);

      const dbEvent = await testPrisma.event.findUnique({ where: { id: event.id } });
      expect(dbEvent?.seatsAvailable).toBe(20);

      const dbBooking = await testPrisma.booking.findUnique({ where: { id: bookingId } });
      expect(dbBooking?.status).toBe('CANCELLED');
      expect(dbBooking?.cancelledAt).not.toBeNull();
    });

    it('rejects cancellation after event has started', async () => {
      const pastEvent = await testPrisma.event.create({
        data: {
          eventCode: 'PAST-CANC',
          name: 'Started Event',
          venue: 'Hall',
          category: 'Theatre',
          dateTime: pastDate(1),
          ticketPriceCents: 3000,
          seatsAvailable: 10,
          totalCapacity: 15
        }
      });

      const booking = await testPrisma.booking.create({
        data: {
          userId: user1Id,
          eventId: pastEvent.id,
          tickets: 2,
          ticketPriceAtBookingCents: 3000,
          totalPriceCents: 6000,
          status: 'CONFIRMED'
        }
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');

      const dbEvent = await testPrisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(dbEvent?.seatsAvailable).toBe(10);
    });
  });
});
