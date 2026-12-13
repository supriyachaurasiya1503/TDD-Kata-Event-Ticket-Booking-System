# Converge — Discover. Book. Experience.

A full-stack, production-quality **Event Ticket Booking System** built with **Node.js, TypeScript, Express, Prisma, PostgreSQL, React, Vite, and Tailwind CSS** using genuine **Red-Green-Refactor Test-Driven Development (TDD)** for the Incubyte Hiring Assessment.

## Live Demo
- **Live Website (Vercel)**: https://tdd-kata-event-ticket-booking-syste-ruby.vercel.app
- **Backend API Health Check (Render)**: https://converge-api-hbfg.onrender.com/api/health
- **GitHub Repository**: https://github.com/supriyachaurasiya1503/TDD-Kata-Event-Ticket-Booking-System

> Note: The backend is hosted on Render's free tier and may take ~30–50 seconds to wake up on the very first request after inactivity.

---

## Features

- **Authentication & Role-Based Access Control (RBAC)**: Secure registration (`USER` role enforced server-side), `bcryptjs` password hashing, JWT authentication, and backend `ADMIN` authorization.
- **Event Discovery & Multi-Filter Search**: Browse upcoming events sorted chronologically; filter by event name, venue, category, date range, and price range (case-insensitive).
- **Concurrency-Safe Ticket Booking**: Atomic conditional updates inside PostgreSQL transactions prevent overselling under concurrent requests, validate whole-number quantities, block past-event bookings, and snapshot ticket prices at booking time.
- **My Bookings & Idempotent Cancellation**: View upcoming, past, and cancelled bookings with original historical totals; cancel eligible bookings before event start with atomic seat restoration.
- **Admin Dashboard**: Create, edit, and soft-delete events (preserving booking history), enforce unique `eventCode`s, add seats atomically, and view live inventory metrics.

---

## Technology Stack

- **Backend**: Node.js 24, TypeScript, Express.js, Prisma ORM, PostgreSQL, JWT, bcryptjs, Zod, Helmet, CORS, express-rate-limit
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, React Hook Form, Zod, Lucide React
- **Testing**: Vitest, Supertest, React Testing Library, Playwright, V8 Coverage

---

## Prerequisites & Local Setup (Windows PowerShell / Cross-Platform)

1. **Install dependencies**:
   ```powershell
   npm install
   ```
2. **Configure environment files**:
   Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`.
3. **Start PostgreSQL**:
   - **With Docker**:
     ```powershell
     docker compose up -d
     ```
   - **Without Docker (Built-in Local Persistent PostgreSQL)**:
     ```powershell
     npm run db:local
     ```
4. **Run migrations & seed realistic data**:
   ```powershell
   npm run db:migrate
   npm run db:seed
   ```
5. **Start the application**:
   ```powershell
   npm run dev
   ```
   - Frontend: `http://localhost:5173` (or next available port shown by Vite)
   - Backend API: `http://localhost:4000`

### Demo Accounts (Development Seed)
- **Customer**: `alex@converge.app` / `Customer@Converge2026`
- **Admin**: `admin@converge.app` / `Admin@Converge2026`

---

## Testing & Verification

| Suite | Command | Result |
|---|---|---|
| Backend Unit & Integration | `npm --workspace=backend run test:coverage` | 29/29 passed (90.31% statement coverage) |
| Frontend Component Tests | `npm --workspace=frontend run test` | 3/3 passed |
| End-to-End (Playwright) | `npx playwright test` | 2/2 passed |
| Lint & Typecheck | `npm run lint && npm run typecheck` | 0 errors |
| Production Build | `npm run build` | Passed |

See [docs/TEST_REPORT.md](docs/TEST_REPORT.md) and [docs/TDD_LOG.md](docs/TDD_LOG.md) for full details.

---

## Screenshots

### Event Discovery Homepage
![Event Discovery Homepage](screenshots/03-homepage-discovery.png)

### Ticket Booking Modal & Confirmation
![Booking Modal](screenshots/06-booking-modal.png)
![Booking Confirmation](screenshots/07-booking-confirmation.png)

### My Bookings & Admin Dashboard
![My Bookings](screenshots/08-my-bookings.png)
![Admin Dashboard](screenshots/10-admin-dashboard.png)

---

## Documentation
- [System Architecture](docs/ARCHITECTURE.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [API Reference](docs/API_REFERENCE.md)
- [TDD Log](docs/TDD_LOG.md)
- [Test Report](docs/TEST_REPORT.md)
- [Requirements Traceability](docs/REQUIREMENTS_TRACEABILITY.md)
- [Engineering Decisions](docs/ENGINEERING_DECISIONS.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Demo Script](docs/DEMO_SCRIPT.md)
- [Technical Interview Prep](docs/INTERVIEW_PREP.md)
- [Submission Summary](SUBMISSION.md)

---

## My AI Usage

### AI Tools Used
- **Antigravity**: Used as the primary AI engineering assistant inside the IDE/workspace.

### How AI Was Used
- **Planning & Architecture**: Structured the monorepo layout, Prisma schema with integer minor-unit pricing, and concurrency-safe transaction design.
- **TDD & Implementation**: Wrote failing integration tests first (`[RED]`), implemented minimum passing backend services/controllers/routes (`[GREEN]`), and refactored lint/type definitions (`refactor`).
- **Frontend & Testing**: Scaffolded the React + Tailwind CSS v4 SPA, React Testing Library component tests, and Playwright E2E tests + screenshot capture.
- **Documentation**: Drafted architecture diagrams, API reference, traceability matrix, and test reports from observed outputs.

### Verification & Attribution
- All AI-generated code was verified by executing `vitest`, `eslint`, `tsc`, `vite build`, and `playwright test` against a real persistent PostgreSQL instance.
- Every AI-assisted Git commit includes the `Co-authored-by: Antigravity <AI@users.noreply.github.com>` trailer.
- Complete unedited session transcripts are preserved in [`prompts/`](prompts/).

>### Personal Reflection
Using Antigravity significantly accelerated boilerplate setup, test-case brainstorming, and end-to-end verification, allowing me to focus more on enforcing strict business rules and concurrency invariants. Following genuine Red-Green-Refactor cycles kept the AI output disciplined—every endpoint and edge case was validated by failing integration tests against a real PostgreSQL database before writing implementation code. Reviewing each diff, running Playwright end-to-end checks, and auditing all database transactions ensured I understood and verified every architectural decision in the final codebase.

## Author
- **Supriya Chaurasiya**
- GitHub: [https://github.com/supriyachaurasiya1503](https://github.com/supriyachaurasiya1503)
- Repository: [https://github.com/supriyachaurasiya1503/TDD-Kata-Event-Ticket-Booking-System](https://github.com/supriyachaurasiya1503/TDD-Kata-Event-Ticket-Booking-System)
