# Engineering Decisions & Trade-offs

1. **Integer Minor Units (`ticketPriceCents`) vs Floating-Point**: Storing prices in integer cents eliminates IEEE-754 rounding errors (e.g. `0.1 + 0.2 !== 0.3`) and converts cleanly at API boundaries via `toCents` / `fromCents`.
2. **Atomic Conditional SQL Updates in Transactions**: Instead of read-then-write inventory checks (which race under concurrency), `bookTickets` executes an atomic `UPDATE ... WHERE seats_available >= tickets AND date_time > NOW()` inside `prisma.$transaction`, and `cancelBooking` executes an atomic `UPDATE ... WHERE status = 'CONFIRMED'` before incrementing seats.
3. **Soft Deletion (`deletedAt`) for Events**: Preserves foreign-key integrity and historical `bookings` records when an admin deletes an event, while filtering `deletedAt: null` from all active listings and searches.
4. **Local Persistent PostgreSQL (`scripts/pg-local.mjs`) + Docker Compose**: Provides both `docker-compose.yml` and an `embedded-postgres` runner so contributors on Windows without Docker Desktop still run against a real persistent PostgreSQL engine.
