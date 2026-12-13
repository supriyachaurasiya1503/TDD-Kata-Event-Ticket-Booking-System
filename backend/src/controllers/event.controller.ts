import type { Request, Response, NextFunction } from 'express';
import { eventService } from '../services/event.service.js';
import {
  createEventSchema,
  searchEventsQuerySchema,
  updateEventSchema
} from '../schemas/event.schema.js';

export class EventController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = createEventSchema.parse(req.body);
      const event = await eventService.createEvent(input);
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  }

  async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const events = await eventService.listUpcomingEvents();
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  }

  async listAdmin(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const events = await eventService.listAdminEvents();
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await eventService.getEventById(String(req.params.id));
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  }

  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = searchEventsQuerySchema.parse(req.query);
      const events = await eventService.searchEvents(query);
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = updateEventSchema.parse(req.body);
      const event = await eventService.updateEvent(String(req.params.id), input);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await eventService.deleteEvent(String(req.params.id));
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}

export const eventController = new EventController();
