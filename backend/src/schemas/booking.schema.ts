import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ required_error: 'tickets is required', invalid_type_error: 'tickets must be a number' })
    .int('tickets must be a whole number')
    .min(1, 'tickets must be at least 1')
});

export const addSeatsSchema = z.object({
  seats: z
    .number({ required_error: 'seats is required', invalid_type_error: 'seats must be a number' })
    .int('seats must be a whole number')
    .min(1, 'seats must be at least 1')
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
