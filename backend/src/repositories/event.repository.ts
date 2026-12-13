import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPriceCents?: number;
  maxPriceCents?: number;
}

export class EventRepository {
  async findById(id: string) {
    return prisma.event.findFirst({
      where: { id, deletedAt: null }
    });
  }

  async findByCode(eventCode: string) {
    return prisma.event.findUnique({
      where: { eventCode }
    });
  }

  async findUpcoming(now: Date) {
    return prisma.event.findMany({
      where: {
        deletedAt: null,
        dateTime: { gt: now }
      },
      orderBy: { dateTime: 'asc' }
    });
  }

  async findAllForAdmin() {
    return prisma.event.findMany({
      where: { deletedAt: null },
      orderBy: { dateTime: 'asc' }
    });
  }

  async search(filters: EventSearchFilters, now: Date) {
    const where: Prisma.EventWhereInput = {
      deletedAt: null,
      dateTime: {
        gt: filters.startDate && filters.startDate > now ? filters.startDate : now,
        ...(filters.endDate ? { lte: filters.endDate } : {})
      }
    };

    if (filters.name) {
      where.name = { contains: filters.name, mode: 'insensitive' };
    }
    if (filters.venue) {
      where.venue = { contains: filters.venue, mode: 'insensitive' };
    }
    if (filters.category) {
      where.category = { equals: filters.category, mode: 'insensitive' };
    }
    if (filters.minPriceCents !== undefined || filters.maxPriceCents !== undefined) {
      where.ticketPriceCents = {
        ...(filters.minPriceCents !== undefined ? { gte: filters.minPriceCents } : {}),
        ...(filters.maxPriceCents !== undefined ? { lte: filters.maxPriceCents } : {})
      };
    }

    return prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' }
    });
  }

  async create(data: {
    eventCode: string;
    name: string;
    description: string;
    venue: string;
    category: string;
    dateTime: Date;
    ticketPriceCents: number;
    seatsAvailable: number;
    totalCapacity: number;
    imageUrl: string;
  }) {
    return prisma.event.create({ data });
  }

  async update(
    id: string,
    data: Partial<{
      eventCode: string;
      name: string;
      description: string;
      venue: string;
      category: string;
      dateTime: Date;
      ticketPriceCents: number;
      seatsAvailable: number;
      totalCapacity: number;
      imageUrl: string;
    }>
  ) {
    return prisma.event.update({
      where: { id },
      data
    });
  }

  async softDelete(id: string) {
    return prisma.event.update({
      where: { id },
      data: { deletedAt: new Date() }
    });
  }
}

export const eventRepository = new EventRepository();
