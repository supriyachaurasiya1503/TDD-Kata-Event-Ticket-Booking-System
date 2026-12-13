# Technical Interview Preparation — Converge

Based directly on the implemented codebase:

- **Architecture**: Layered Express + TypeScript backend (`routes` -> `controllers` -> `services` -> `repositories` -> Prisma/PostgreSQL) paired with a React 19 + TanStack Query + Tailwind CSS v4 SPA.
- **Auth & RBAC**: `AuthService` hashes passwords with `bcryptjs` (cost 10) and forces `role: 'USER'` on public registration. `authenticate` verifies the JWT signature and expiry; `requireAdmin` enforces `req.user.role === 'ADMIN'` on admin routes.
- **Concurrency & Race Conditions**:
  - *Overselling*: `BookingService.bookTickets` runs `tx.event.updateMany` with `seatsAvailable: { gte: tickets }` and `dateTime: { gt: now }`. PostgreSQL acquires a row-level lock on the `events` row during `UPDATE`, so concurrent transactions serialize and only the winners decrement `seatsAvailable`. Additionally, a PostgreSQL `CHECK ("seats_available" >= 0)` constraint acts as a final safety net.
  - *Double Cancellation*: `BookingService.cancelBooking` runs `tx.booking.updateMany` with `status: 'CONFIRMED'`. Only the single winning transaction gets `count === 1` and increments `seatsAvailable`.
- **TDD Methodology**: Every backend module was built in Red-Green-Refactor cycles (see `git log` and `docs/TDD_LOG.md`), starting with Supertest integration tests against a dedicated persistent PostgreSQL test database on port 5433.
