import type { Request, Response, NextFunction } from 'express';
import { bookingService } from '../services/booking.service.js';
import { addSeatsSchema, bookTicketsSchema } from '../schemas/booking.schema.js';

export class BookingController {
  async book(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = bookTicketsSchema.parse(req.body);
      const booking = await bookingService.bookTickets(
        req.user!.id,
        String(req.params.id),
        input.tickets
      );
      res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  }

  async addSeats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = addSeatsSchema.parse(req.body);
      const event = await bookingService.addSeats(String(req.params.id), input.seats);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  }

  async myBookings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const bookings = await bookingService.getMyBookings(req.user!.id);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  }

  async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await bookingService.cancelBooking(req.user!.id, String(req.params.id));
      res.status(200).json({ booking });
    } catch (error) {
      next(error);
    }
  }
}

export const bookingController = new BookingController();
