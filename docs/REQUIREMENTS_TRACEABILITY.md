# Requirements Traceability Matrix

| Requirement | PDF Section | Implementation | Verification | Status |
|---|---|---|---|---|
| Node.js + TypeScript + Express API | 1. Backend API | `backend/src/app.ts` | Integration tests + Build | Implemented and verified |
| Persistent PostgreSQL database | 1. Backend API | `backend/prisma/schema.prisma` | Migrations + Integration tests | Implemented and verified |
| `POST /api/auth/register` | 1. API Endpoints | `backend/src/controllers/auth.controller.ts` | `auth.test.ts` (4 tests) | Implemented and verified |
| `POST /api/auth/login` | 1. API Endpoints | `backend/src/controllers/auth.controller.ts` | `auth.test.ts` (3 tests) | Implemented and verified |
| JWT auth & Admin RBAC | 1. User Auth | `backend/src/middleware/auth.ts` | `auth.test.ts` (2 tests) | Implemented and verified |
| `POST /api/events` (Admin) | 1. API Endpoints | `backend/src/controllers/event.controller.ts` | `events.test.ts` (3 tests) | Implemented and verified |
| `GET /api/events` (Upcoming) | 1. API Endpoints | `backend/src/services/event.service.ts` | `events.test.ts` (1 test) | Implemented and verified |
| `GET /api/events/search` | 1. API Endpoints | `backend/src/repositories/event.repository.ts` | `events.test.ts` (2 tests) | Implemented and verified |
| `PUT /api/events/:id` (Admin) | 1. API Endpoints | `backend/src/services/event.service.ts` | `events.test.ts` (1 test) | Implemented and verified |
| `DELETE /api/events/:id` (Admin) | 1. API Endpoints | `backend/src/services/event.service.ts` | `events.test.ts` (1 test) | Implemented and verified |
| `POST /api/events/:id/book` | 1. API Endpoints | `backend/src/services/booking.service.ts` | `bookings.test.ts` (4 tests) | Implemented and verified |
| `POST /api/events/:id/add-seats` | 1. API Endpoints | `backend/src/services/booking.service.ts` | `bookings.test.ts` (1 test) | Implemented and verified |
| `GET /api/bookings/me` | 1. API Endpoints | `backend/src/services/booking.service.ts` | `bookings.test.ts` (1 test) | Implemented and verified |
| `POST /api/bookings/:id/cancel` | 1. API Endpoints | `backend/src/services/booking.service.ts` | `bookings.test.ts` (2 tests) | Implemented and verified |
| Unique eventCode invariant | Business rules | `schema.prisma` + `event.service.ts` | `events.test.ts` | Implemented and verified |
| Ticket count & no past bookings | Business rules | `booking.schema.ts` + `booking.service.ts` | `bookings.test.ts` | Implemented and verified |
| Booking price snapshot | Business rules | `booking.service.ts` | `bookings.test.ts` | Implemented and verified |
| React + Tailwind SPA | 2. Frontend | `frontend/src/` | `app.test.tsx` + `converge.spec.ts` | Implemented and verified |
| Red-Green-Refactor TDD history | Process 1 | Git history + `docs/TDD_LOG.md` | `git log` | Implemented and verified |
| AI Co-authorship trailers | Process 4 | Git commit trailers | `git log` | Implemented and verified |
| `My AI Usage` in README | Deliverables | `README.md` | Present (user to review reflection) | Implemented and verified |
| Original AI prompts in `prompts/` | Deliverables | `prompts/` | Transcript copied | Implemented and verified |
| Screenshots & Test Report | Deliverables | `screenshots/` + `docs/TEST_REPORT.md` | 12 real screenshots | Implemented and verified |
| Live cloud deployment (optional) | Deliverables | `render.yaml` + `frontend/vercel.json` | Deployed on Vercel + Render + Render PostgreSQL | Implemented and verified |
