# System Architecture — Converge

**Converge — Discover. Book. Experience.** uses a clean, layered monolithic architecture separating the React SPA frontend from the Express + Prisma REST API and PostgreSQL database.

## System Overview

```mermaid
flowchart LR
  User["Customer / Admin Browser"] -->|"HTTPS / JSON"| SPA["React + Vite + Tailwind SPA"]
  SPA -->|"REST API + JWT Bearer"| API["Express.js API (TypeScript)"]
  API -->|"Zod Validation & Middleware"| Services["Domain Services (Auth, Event, Booking)"]
  Services -->|"Prisma ORM / Atomic SQL"| DB["PostgreSQL 16/17"]
```

## Authentication & Authorization Flow

```mermaid
sequenceDiagram
  participant C as Client
  participant A as AuthController / AuthService
  participant DB as PostgreSQL
  C->>A: POST /api/auth/register or /login
  A->>DB: Lookup user by normalized email
  A->>A: Verify bcryptjs hash / hash password
  A-->>C: 200/201 { user (safe), token (JWT) }
  C->>A: Protected Request (Authorization: Bearer token)
  A->>A: authenticate() verifies JWT signature & exp
  A->>A: requireAdmin() checks role === 'ADMIN'
```

## Booking Transaction Flow (Concurrency-Safe)

```mermaid
sequenceDiagram
  participant C as Concurrent Clients
  participant S as BookingService
  participant DB as PostgreSQL Transaction
  C->>S: POST /api/events/:id/book { tickets }
  S->>DB: BEGIN TRANSACTION
  S->>DB: UPDATE events SET seats_available = seats_available - N WHERE id = :id AND deleted_at IS NULL AND date_time > NOW() AND seats_available >= N
  alt count === 0
    DB-->>S: 0 rows updated
    S-->>C: 404 Not Found / 409 Started / 409 Insufficient Seats
  else count === 1
    S->>DB: INSERT INTO bookings (ticketPriceAtBookingCents, totalPriceCents, status='CONFIRMED')
    DB-->>S: COMMIT
    S-->>C: 201 Created { booking }
  end
```

## Cancellation Transaction Flow (Idempotent)

```mermaid
sequenceDiagram
  participant C as Client
  participant S as BookingService
  participant DB as PostgreSQL Transaction
  C->>S: POST /api/bookings/:id/cancel
  S->>DB: BEGIN TRANSACTION
  S->>DB: Verify ownership & event.dateTime > NOW()
  S->>DB: UPDATE bookings SET status='CANCELLED', cancelled_at=NOW() WHERE id=:id AND user_id=:uid AND status='CONFIRMED'
  alt count === 0
    S-->>C: 409 BOOKING_ALREADY_CANCELLED
  else count === 1
    S->>DB: UPDATE events SET seats_available = seats_available + tickets
    DB-->>S: COMMIT
    S-->>C: 200 OK { booking }
  end
```
