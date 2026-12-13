import { Router } from 'express';
import { eventController } from '../controllers/event.controller.js';
import { bookingController } from '../controllers/booking.controller.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

export const eventRouter = Router();

eventRouter.use(authenticate);

eventRouter.get('/search', (req, res, next) => eventController.search(req, res, next));
eventRouter.get('/admin/all', requireAdmin, (req, res, next) =>
  eventController.listAdmin(req, res, next)
);
eventRouter.get('/', (req, res, next) => eventController.list(req, res, next));
eventRouter.get('/:id', (req, res, next) => eventController.getById(req, res, next));
eventRouter.post('/', requireAdmin, (req, res, next) => eventController.create(req, res, next));
eventRouter.put('/:id', requireAdmin, (req, res, next) => eventController.update(req, res, next));
eventRouter.delete('/:id', requireAdmin, (req, res, next) => eventController.delete(req, res, next));

eventRouter.post('/:id/book', (req, res, next) => bookingController.book(req, res, next));
eventRouter.post('/:id/add-seats', requireAdmin, (req, res, next) =>
  bookingController.addSeats(req, res, next)
);
