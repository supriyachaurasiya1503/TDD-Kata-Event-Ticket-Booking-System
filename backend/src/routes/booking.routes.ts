import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller.js';
import { authenticate } from '../middleware/auth.js';

export const bookingRouter = Router();

bookingRouter.use(authenticate);

bookingRouter.get('/me', (req, res, next) => bookingController.myBookings(req, res, next));
bookingRouter.post('/:id/cancel', (req, res, next) => bookingController.cancel(req, res, next));
