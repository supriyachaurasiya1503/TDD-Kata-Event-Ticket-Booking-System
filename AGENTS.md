# AGENTS.md — Converge Event Ticket Booking System

## Project Overview
**Converge — Discover. Book. Experience.**
Built for the Incubyte Hiring Assessment (TDD Kata: Event Ticket Booking System).

## Mandatory Technology Stack
- **Backend**: Node.js, TypeScript, Express.js, Prisma ORM, PostgreSQL, JWT, bcryptjs, Zod, Helmet, CORS, express-rate-limit
- **Frontend**: React, TypeScript, Vite, HTML5, CSS3, Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod, Lucide React
- **Testing**: Vitest, Supertest, React Testing Library, Playwright

## Mandatory 11 REST API Endpoints
- `POST /api/auth/register` (Public)
- `POST /api/auth/login` (Public)
- `POST /api/events` (Admin only)
- `GET /api/events` (Authenticated)
- `GET /api/events/search` (Authenticated)
- `PUT /api/events/:id` (Admin only)
- `DELETE /api/events/:id` (Admin only)
- `POST /api/events/:id/book` (Authenticated)
- `POST /api/events/:id/add-seats` (Admin only)
- `GET /api/bookings/me` (Authenticated)
- `POST /api/bookings/:id/cancel` (Booking owner only)

## TDD & Git Rules
1. Follow genuine **Red-Green-Refactor** cycles for every backend feature:
   - Write failing tests first -> run tests -> verify expected failure -> commit `[RED]`
   - Write minimum code to pass -> run tests -> verify pass -> commit `[GREEN]`
   - Refactor cleanly -> run tests -> commit `refactor(...)`
2. Every AI-assisted commit MUST include two blank lines followed by:
   `Co-authored-by: Antigravity <AI@users.noreply.github.com>`
3. Never fabricate test results, backdate commits, or squash TDD history.
4. Never commit `.env` files, secrets, `node_modules`, or build caches.

## Architecture & Security Rules
- Separate routes, controllers, services, and repositories.
- Store money in integer minor units (cents) or Prisma Decimal; never use unsafe floats for booking totals.
- Enforce all business rules and RBAC on the backend.
- Use database transactions and atomic conditional updates / row locking for booking and cancellation to prevent race conditions.
- Use UTC timestamps internally; display local date/time on the frontend.
