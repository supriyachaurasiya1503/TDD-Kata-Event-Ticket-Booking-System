import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { createApp } from '../../src/app.js';
import { testPrisma, resetDatabase } from '../helpers/testDb.js';

describe('Authentication & Authorization API', () => {
  const app = createApp();

  beforeAll(async () => {
    process.env.JWT_SECRET = 'converge-test-jwt-secret-key-2026-minimum-32-chars';
    process.env.JWT_EXPIRES_IN = '1h';
    await testPrisma.$connect();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await resetDatabase();
    await testPrisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user with USER role and returns safe profile without passwordHash', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Aarav Sharma',
        email: '  Aarav.Sharma@Example.com ',
        password: 'Password123!'
      });

      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({
        name: 'Aarav Sharma',
        email: 'aarav.sharma@example.com',
        role: 'USER'
      });
      expect(res.body.user.id).toBeDefined();
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.token).toBeTypeOf('string');

      const dbUser = await testPrisma.user.findUnique({
        where: { email: 'aarav.sharma@example.com' }
      });
      expect(dbUser).not.toBeNull();
      expect(dbUser?.role).toBe('USER');
      expect(dbUser?.passwordHash).not.toBe('Password123!');
    });

    it('prevents privilege escalation when role ADMIN is supplied during public registration', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Attacker',
        email: 'attacker@example.com',
        password: 'Password123!',
        role: 'ADMIN'
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('USER');

      const dbUser = await testPrisma.user.findUnique({
        where: { email: 'attacker@example.com' }
      });
      expect(dbUser?.role).toBe('USER');
    });

    it('rejects duplicate email registration with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'First User',
        email: 'duplicate@example.com',
        password: 'Password123!'
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'DUPLICATE@example.com',
        password: 'Password123!'
      });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('rejects invalid email and weak password with 400', async () => {
      const badEmail = await request(app).post('/api/auth/register').send({
        name: 'Test',
        email: 'not-an-email',
        password: 'Password123!'
      });
      expect(badEmail.status).toBe(400);

      const weakPassword = await request(app).post('/api/auth/register').send({
        name: 'Test',
        email: 'valid@example.com',
        password: '123'
      });
      expect(weakPassword.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      const passwordHash = await bcrypt.hash('StrongPass123!', 10);
      await testPrisma.user.create({
        data: {
          name: 'Priya Patel',
          email: 'priya@example.com',
          passwordHash,
          role: 'USER'
        }
      });
    });

    it('logs in with valid credentials and returns JWT and user profile', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'PRIYA@example.com',
        password: 'StrongPass123!'
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Priya Patel',
        email: 'priya@example.com',
        role: 'USER'
      });
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('rejects incorrect password with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'priya@example.com',
        password: 'WrongPassword!'
      });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('rejects non-existent email with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'StrongPass123!'
      });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });
  });

  describe('JWT & Role Authorization Middleware', () => {
    it('rejects missing, malformed, and expired tokens on protected endpoints with 401', async () => {
      const noToken = await request(app).get('/api/events');
      expect(noToken.status).toBe(401);

      const badToken = await request(app)
        .get('/api/events')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(badToken.status).toBe(401);

      const expiredToken = jwt.sign(
        { sub: 'user-1', email: 'a@b.com', role: 'USER' },
        process.env.JWT_SECRET!,
        { expiresIn: -10 }
      );
      const expiredRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${expiredToken}`);
      expect(expiredRes.status).toBe(401);
    });

    it('rejects non-admin users from admin-only endpoints with 403', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Regular User',
        email: 'user@example.com',
        password: 'Password123!'
      });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${reg.body.token}`)
        .send({
          eventCode: 'EVT-001',
          name: 'Unauthorized Event',
          venue: 'Main Hall',
          category: 'Conference',
          dateTime: new Date(Date.now() + 86400000).toISOString(),
          ticketPrice: 50,
          seatsAvailable: 100
        });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });
  });
});
