import { eventRepository } from '../repositories/event.repository.js';
import { ConflictError, NotFoundError } from '../utils/errors.js';
import { fromCents, toCents } from '../utils/money.js';
import type {
  CreateEventInput,
  SearchEventsQuery,
  UpdateEventInput
} from '../schemas/event.schema.js';
import type { Event } from '@prisma/client';

export interface EventDto {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  totalCapacity: number;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

export function toEventDto(event: Event): EventDto {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    description: event.description,
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime.toISOString(),
    ticketPrice: fromCents(event.ticketPriceCents),
    seatsAvailable: event.seatsAvailable,
    totalCapacity: event.totalCapacity,
    imageUrl: event.imageUrl,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString()
  };
}

export class EventService {
  async createEvent(input: CreateEventInput): Promise<EventDto> {
    const existing = await eventRepository.findByCode(input.eventCode);
    if (existing) {
      throw new ConflictError(
        'EVENT_CODE_ALREADY_EXISTS',
        `Event code "${input.eventCode}" is already in use.`
      );
    }

    const event = await eventRepository.create({
      eventCode: input.eventCode,
      name: input.name,
      description: input.description,
      venue: input.venue,
      category: input.category,
      dateTime: new Date(input.dateTime),
      ticketPriceCents: toCents(input.ticketPrice),
      seatsAvailable: input.seatsAvailable,
      totalCapacity: input.seatsAvailable,
      imageUrl: input.imageUrl
    });

    return toEventDto(event);
  }

  async listUpcomingEvents(now = new Date()): Promise<EventDto[]> {
    const events = await eventRepository.findUpcoming(now);
    return events.map(toEventDto);
  }

  async listAdminEvents(): Promise<EventDto[]> {
    const events = await eventRepository.findAllForAdmin();
    return events.map(toEventDto);
  }

  async getEventById(id: string): Promise<EventDto> {
    const event = await eventRepository.findById(id);
    if (!event) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found.');
    }
    return toEventDto(event);
  }

  async searchEvents(query: SearchEventsQuery, now = new Date()): Promise<EventDto[]> {
    const events = await eventRepository.search(
      {
        name: query.name,
        venue: query.venue,
        category: query.category,
        startDate: query.startDate ? new Date(query.startDate) : undefined,
        endDate: query.endDate ? new Date(query.endDate) : undefined,
        minPriceCents: query.minPrice !== undefined ? toCents(query.minPrice) : undefined,
        maxPriceCents: query.maxPrice !== undefined ? toCents(query.maxPrice) : undefined
      },
      now
    );
    return events.map(toEventDto);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventDto> {
    const existing = await eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found.');
    }

    if (input.eventCode && input.eventCode !== existing.eventCode) {
      const codeOwner = await eventRepository.findByCode(input.eventCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError(
          'EVENT_CODE_ALREADY_EXISTS',
          `Event code "${input.eventCode}" is already in use.`
        );
      }
    }

    const updated = await eventRepository.update(id, {
      ...(input.eventCode !== undefined ? { eventCode: input.eventCode } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.venue !== undefined ? { venue: input.venue } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.dateTime !== undefined ? { dateTime: new Date(input.dateTime) } : {}),
      ...(input.ticketPrice !== undefined
        ? { ticketPriceCents: toCents(input.ticketPrice) }
        : {}),
      ...(input.seatsAvailable !== undefined
        ? {
            seatsAvailable: input.seatsAvailable,
            totalCapacity: Math.max(existing.totalCapacity, input.seatsAvailable)
          }
        : {}),
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {})
    });

    return toEventDto(updated);
  }

  async deleteEvent(id: string): Promise<{ message: string }> {
    const existing = await eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found.');
    }

    await eventRepository.softDelete(id);
    return { message: 'Event removed from active listings.' };
  }
}

export const eventService = new EventService();
