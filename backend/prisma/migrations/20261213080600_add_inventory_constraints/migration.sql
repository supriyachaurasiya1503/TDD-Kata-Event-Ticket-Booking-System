-- Database-level invariants for inventory and money
ALTER TABLE "events"
  ADD CONSTRAINT "events_seats_available_non_negative" CHECK ("seats_available" >= 0),
  ADD CONSTRAINT "events_total_capacity_non_negative" CHECK ("total_capacity" >= 0),
  ADD CONSTRAINT "events_ticket_price_non_negative" CHECK ("ticket_price_cents" >= 0);

ALTER TABLE "bookings"
  ADD CONSTRAINT "bookings_tickets_positive" CHECK ("tickets" >= 1),
  ADD CONSTRAINT "bookings_ticket_price_non_negative" CHECK ("ticket_price_at_booking_cents" >= 0),
  ADD CONSTRAINT "bookings_total_price_non_negative" CHECK ("total_price_cents" >= 0);
