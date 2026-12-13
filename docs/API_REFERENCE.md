# API Reference — Converge

Base URL: `http://localhost:4000/api`

All protected endpoints require header: `Authorization: Bearer <jwt-token>`

Error responses follow a consistent envelope:
```json
{
  "error": {
    "code": "INSUFFICIENT_SEATS",
    "message": "Only 3 ticket(s) are currently available."
  }
}
```

## Health
- `GET /api/health` — Public health check (`200 { status: "ok", service: "converge-api" }`).

## Authentication (Public)
1. `POST /api/auth/register`
   - Body: `{ "name": "Alex Rivera", "email": "alex@example.com", "password": "Password123!" }`
   - Returns: `201 { user, token }`. Always assigns `role: "USER"`.
   - Errors: `400 VALIDATION_ERROR`, `409 EMAIL_ALREADY_EXISTS`.
2. `POST /api/auth/login`
   - Body: `{ "email": "alex@example.com", "password": "Password123!" }`
   - Returns: `200 { user, token }`.
   - Errors: `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`.

## Events (Protected)
3. `POST /api/events` (Admin only)
   - Body: `{ eventCode, name, description?, venue, category, dateTime, ticketPrice, seatsAvailable, imageUrl? }`
   - Returns: `201 { event }`.
   - Errors: `400 VALIDATION_ERROR`, `401`, `403 FORBIDDEN`, `409 EVENT_CODE_ALREADY_EXISTS`.
4. `GET /api/events` (Authenticated)
   - Returns: `200 { events }` — all upcoming, non-deleted events sorted by `dateTime` ascending.
5. `GET /api/events/search` (Authenticated)
   - Query params: `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`.
   - Returns: `200 { events }`.
   - Errors: `400 VALIDATION_ERROR` for invalid date/price ranges.
6. `GET /api/events/:id` (Authenticated)
   - Returns: `200 { event }` or `404 EVENT_NOT_FOUND`.
7. `GET /api/events/admin/all` (Admin only)
   - Returns: `200 { events }` including past non-deleted events for admin management.
8. `PUT /api/events/:id` (Admin only)
   - Body: partial event fields.
   - Returns: `200 { event }`.
   - Errors: `404 EVENT_NOT_FOUND`, `409 EVENT_CODE_ALREADY_EXISTS`.
9. `DELETE /api/events/:id` (Admin only)
   - Soft-deletes the event (`deletedAt` set) while preserving booking history.
   - Returns: `200 { message }`.

## Bookings (Protected)
10. `POST /api/events/:id/book` (Authenticated)
    - Body: `{ "tickets": 2 }` (positive integer >= 1).
    - Returns: `201 { booking }`.
    - Errors: `400 VALIDATION_ERROR`, `404 EVENT_NOT_FOUND`, `409 EVENT_ALREADY_STARTED`, `409 INSUFFICIENT_SEATS`.
11. `POST /api/events/:id/add-seats` (Admin only)
    - Body: `{ "seats": 50 }` (positive integer >= 1).
    - Returns: `200 { event }`.
12. `GET /api/bookings/me` (Authenticated)
    - Returns: `200 { bookings }` belonging exclusively to the authenticated user.
13. `POST /api/bookings/:id/cancel` (Booking owner only)
    - Returns: `200 { booking }` with `status: "CANCELLED"` and restored seats.
    - Errors: `403 FORBIDDEN`, `404 BOOKING_NOT_FOUND`, `409 EVENT_ALREADY_STARTED`, `409 BOOKING_ALREADY_CANCELLED`.
