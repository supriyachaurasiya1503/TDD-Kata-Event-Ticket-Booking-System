import { describe, it, expect } from 'vitest';
import { toCents, fromCents } from '../../src/utils/money.js';
import { bookTicketsSchema, addSeatsSchema } from '../../src/schemas/booking.schema.js';
import { searchEventsQuerySchema } from '../../src/schemas/event.schema.js';
import {
  AppError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError
} from '../../src/utils/errors.js';

describe('Money minor-unit utilities', () => {
  it('converts dollars to integer cents without floating-point drift', () => {
    expect(toCents(19.99)).toBe(1999);
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(fromCents(1999)).toBe(19.99);
    expect(fromCents(0)).toBe(0);
  });
});

describe('Booking & Event Zod schemas', () => {
  it('validates whole-number ticket and seat counts', () => {
    expect(bookTicketsSchema.safeParse({ tickets: 2 }).success).toBe(true);
    expect(bookTicketsSchema.safeParse({ tickets: 0 }).success).toBe(false);
    expect(bookTicketsSchema.safeParse({ tickets: 2.5 }).success).toBe(false);
    expect(addSeatsSchema.safeParse({ seats: 50 }).success).toBe(true);
    expect(addSeatsSchema.safeParse({ seats: -1 }).success).toBe(false);
  });

  it('rejects inconsistent date and price ranges in search query', () => {
    expect(
      searchEventsQuerySchema.safeParse({
        startDate: '2026-12-20T00:00:00Z',
        endDate: '2026-12-10T00:00:00Z'
      }).success
    ).toBe(false);

    expect(
      searchEventsQuerySchema.safeParse({
        minPrice: 100,
        maxPrice: 50
      }).success
    ).toBe(false);

    expect(
      searchEventsQuerySchema.safeParse({
        minPrice: 20,
        maxPrice: 100
      }).success
    ).toBe(true);
  });
});

describe('AppError hierarchy', () => {
  it('sets expected HTTP status codes and error codes', () => {
    expect(new BadRequestError('BAD', 'msg')).toMatchObject({ statusCode: 400, code: 'BAD' });
    expect(new UnauthorizedError()).toMatchObject({ statusCode: 401, code: 'UNAUTHORIZED' });
    expect(new ForbiddenError()).toMatchObject({ statusCode: 403, code: 'FORBIDDEN' });
    expect(new NotFoundError()).toMatchObject({ statusCode: 404, code: 'NOT_FOUND' });
    expect(new ConflictError('DUP', 'msg')).toMatchObject({ statusCode: 409, code: 'DUP' });
    expect(new AppError(418, 'TEAPOT', 'short')).toMatchObject({ statusCode: 418 });
  });
});
