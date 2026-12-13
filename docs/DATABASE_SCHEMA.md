# Database Schema — Converge

Converge uses **PostgreSQL** with Prisma ORM (`backend/prisma/schema.prisma`) and database-level `CHECK` constraints (`20261213080600_add_inventory_constraints`).

## Entity-Relationship Diagram

```mermaid
erDiagram
  USERS ||--o{ BOOKINGS : places
  EVENTS ||--o{ BOOKINGS : receives

  USERS {
    uuid id PK
    string name
    string email UK
    string password_hash
    enum role "USER | ADMIN"
    datetime created_at
    datetime updated_at
  }

  EVENTS {
    uuid id PK
    string event_code UK
    string name
    string description
    string venue
    string category
    datetime date_time
    int ticket_price_cents "CHECK >= 0"
    int seats_available "CHECK >= 0"
    int total_capacity "CHECK >= 0"
    string image_url
    datetime deleted_at
    datetime created_at
    datetime updated_at
  }

  BOOKINGS {
    uuid id PK
    uuid user_id FK
    uuid event_id FK
    int tickets "CHECK >= 1"
    int ticket_price_at_booking_cents "CHECK >= 0"
    int total_price_cents "CHECK >= 0"
    datetime booked_at
    enum status "CONFIRMED | CANCELLED"
    datetime cancelled_at
  }
```

## Key Design Invariants
- **Money in minor units (`Int` cents)**: Avoids IEEE-754 floating-point drift on booking totals.
- **Database CHECK constraints**: Guarantees `seats_available >= 0` and `tickets >= 1` even under direct SQL writes.
- **Soft deletion (`deleted_at`)**: Removes deleted events from active listings while preserving foreign-key integrity and historical `bookings` records.
- **Price snapshot**: `ticket_price_at_booking_cents` and `total_price_cents` are persisted at booking time so later event price updates never mutate past receipts.
