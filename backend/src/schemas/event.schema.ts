import { z } from 'zod';

const isoDateString = z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
  message: 'Invalid ISO date/time string'
});

export const createEventSchema = z.object({
  eventCode: z
    .string({ required_error: 'Event code is required' })
    .trim()
    .min(2, 'Event code must be at least 2 characters')
    .max(40, 'Event code must be at most 40 characters'),
  name: z
    .string({ required_error: 'Event name is required' })
    .trim()
    .min(2, 'Event name must be at least 2 characters')
    .max(160),
  description: z.string().trim().max(2000).optional().default(''),
  venue: z
    .string({ required_error: 'Venue is required' })
    .trim()
    .min(2, 'Venue must be at least 2 characters')
    .max(200),
  category: z
    .string({ required_error: 'Category is required' })
    .trim()
    .min(2, 'Category is required')
    .max(60),
  dateTime: isoDateString,
  ticketPrice: z
    .number({ required_error: 'Ticket price is required' })
    .min(0, 'Ticket price cannot be negative'),
  seatsAvailable: z
    .number({ required_error: 'Seats available is required' })
    .int('Seats available must be a whole number')
    .min(0, 'Seats available cannot be negative'),
  imageUrl: z.string().trim().max(500).optional().default('')
});

export const updateEventSchema = z.object({
  eventCode: z.string().trim().min(2).max(40).optional(),
  name: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(2000).optional(),
  venue: z.string().trim().min(2).max(200).optional(),
  category: z.string().trim().min(2).max(60).optional(),
  dateTime: isoDateString.optional(),
  ticketPrice: z.number().min(0, 'Ticket price cannot be negative').optional(),
  seatsAvailable: z.number().int('Seats available must be a whole number').min(0).optional(),
  imageUrl: z.string().trim().max(500).optional()
});

export const searchEventsQuerySchema = z
  .object({
    name: z.string().trim().optional(),
    venue: z.string().trim().optional(),
    category: z.string().trim().optional(),
    startDate: isoDateString.optional(),
    endDate: isoDateString.optional(),
    minPrice: z.coerce.number().min(0, 'minPrice cannot be negative').optional(),
    maxPrice: z.coerce.number().min(0, 'maxPrice cannot be negative').optional()
  })
  .superRefine((data, ctx) => {
    if (data.startDate && data.endDate && Date.parse(data.startDate) > Date.parse(data.endDate)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['startDate'],
        message: 'startDate must be before or equal to endDate'
      });
    }
    if (
      data.minPrice !== undefined &&
      data.maxPrice !== undefined &&
      data.minPrice > data.maxPrice
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minPrice'],
        message: 'minPrice must be less than or equal to maxPrice'
      });
    }
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
