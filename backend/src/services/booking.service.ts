import { prisma } from '../config/prisma.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../utils/errors.js';
import { fromCents } from '../utils/money.js';
import { toEventDto, type EventDto } from './event.service.js';

export interface BookingDto {
  id: string;
  userId: string;
  eventId: string;
  eventCode: string;
  eventName: string;
  venue: string;
  category: string;
  eventDateTime: string;
  tickets: number;
  ticketPriceAtBooking: number;
  totalPrice: number;
  bookedAt: string;
  status: 'CONFIRMED' | 'CANCELLED';
  cancelledAt: string | null;
  canCancel: boolean;
}

export class BookingService {
  async bookTickets(userId: string, eventId: string, tickets: number): Promise<BookingDto> {
    return prisma.$transaction(async (tx) => {
      const now = new Date();

      // Atomic conditional decrement prevents overselling under concurrency
      const updatedCount = await tx.event.updateMany({
        where: {
          id: eventId,
          deletedAt: null,
          dateTime: { gt: now },
          seatsAvailable: { gte: tickets }
        },
        data: {
          seatsAvailable: { decrement: tickets }
        }
      });

      if (updatedCount.count === 0) {
        const event = await tx.event.findFirst({
          where: { id: eventId, deletedAt: null }
        });
        if (!event) {
          throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found.');
        }
        if (event.dateTime <= now) {
          throw new ConflictError(
            'EVENT_ALREADY_STARTED',
            'Cannot book tickets for an event that has already started.'
          );
        }
        throw new ConflictError(
          'INSUFFICIENT_SEATS',
          `Only ${event.seatsAvailable} ticket(s) are currently available.`
        );
      }

      const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
      const ticketPriceAtBookingCents = event.ticketPriceCents;
      const totalPriceCents = ticketPriceAtBookingCents * tickets;

      const booking = await tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          ticketPriceAtBookingCents,
          totalPriceCents,
          status: 'CONFIRMED'
        },
        include: { event: true }
      });

      return this.toBookingDto(booking, now);
    });
  }

  async addSeats(eventId: string, seats: number): Promise<EventDto> {
    const existing = await prisma.event.findFirst({
      where: { id: eventId, deletedAt: null }
    });
    if (!existing) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found.');
    }

    const updated = await prisma.event.update({
      where: { id: eventId },
      data: {
        seatsAvailable: { increment: seats },
        totalCapacity: { increment: seats }
      }
    });

    return toEventDto(updated);
  }

  async getMyBookings(userId: string, now = new Date()): Promise<BookingDto[]> {
    const bookings = await prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' }
    });

    return bookings.map((b) => this.toBookingDto(b, now));
  }

  async cancelBooking(userId: string, bookingId: string): Promise<BookingDto> {
    return prisma.$transaction(async (tx) => {
      const now = new Date();
      const existing = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true }
      });

      if (!existing) {
        throw new NotFoundError('BOOKING_NOT_FOUND', 'Booking not found.');
      }

      if (existing.userId !== userId) {
        throw new ForbiddenError('FORBIDDEN', 'You can only cancel your own bookings.');
      }

      if (existing.event.dateTime <= now) {
        throw new ConflictError(
          'EVENT_ALREADY_STARTED',
          'Bookings cannot be cancelled after the event has started.'
        );
      }

      // Atomic conditional transition prevents double seat restoration on concurrent requests
      const cancelled = await tx.booking.updateMany({
        where: {
          id: bookingId,
          userId,
          status: 'CONFIRMED'
        },
        data: {
          status: 'CANCELLED',
          cancelledAt: now
        }
      });

      if (cancelled.count === 0) {
        throw new ConflictError(
          'BOOKING_ALREADY_CANCELLED',
          'This booking has already been cancelled.'
        );
      }

      await tx.event.update({
        where: { id: existing.eventId },
        data: {
          seatsAvailable: { increment: existing.tickets }
        }
      });

      const updatedBooking = await tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true }
      });

      return this.toBookingDto(updatedBooking, now);
    });
  }

  private toBookingDto(
    booking: {
      id: string;
      userId: string;
      eventId: string;
      tickets: number;
      ticketPriceAtBookingCents: number;
      totalPriceCents: number;
      bookedAt: Date;
      status: 'CONFIRMED' | 'CANCELLED';
      cancelledAt: Date | null;
      event: {
        eventCode: string;
        name: string;
        venue: string;
        category: string;
        dateTime: Date;
      };
    },
    now: Date
  ): BookingDto {
    const canCancel = booking.status === 'CONFIRMED' && booking.event.dateTime > now;
    return {
      id: booking.id,
      userId: booking.userId,
      eventId: booking.eventId,
      eventCode: booking.event.eventCode,
      eventName: booking.event.name,
      venue: booking.event.venue,
      category: booking.event.category,
      eventDateTime: booking.event.dateTime.toISOString(),
      tickets: booking.tickets,
      ticketPriceAtBooking: fromCents(booking.ticketPriceAtBookingCents),
      totalPrice: fromCents(booking.totalPriceCents),
      bookedAt: booking.bookedAt.toISOString(),
      status: booking.status,
      cancelledAt: booking.cancelledAt ? booking.cancelledAt.toISOString() : null,
      canCancel
    };
  }
}

export const bookingService = new BookingService();
