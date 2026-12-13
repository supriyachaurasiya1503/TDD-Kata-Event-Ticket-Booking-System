# TDD Development Log

This log records genuine Red-Green-Refactor cycles executed during the development of **Converge — Event Ticket Booking System**.

| Cycle | Phase | Feature / Requirement | Command | Observed Result | Commit |
|---|---|---|---|---|---|
| 0 | Setup | Initialize fresh assessment repository | `git init -b main` | Repository initialized | `612416a` |
| 0b | Setup | Backend tooling, Prisma schema & migrations | `prisma migrate deploy` | 2 migrations applied to dev & test DBs | `2424dc0` |
| 1 | RED | Auth registration, login, JWT & RBAC tests | `npm --workspace=backend run test` | Failed: `Cannot find module '../../src/app.js'` | `5eb4708` |
| 1 | GREEN | AuthController, AuthService, UserRepository, JWT & RBAC | `npm --workspace=backend run test` | 9/9 tests passed | `e6dcc1d` |
| 2 | RED | Events CRUD, search filters & soft-delete tests | `npm --workspace=backend run test` | 8/8 new event tests failed (501/404) | `992740a` |
| 2 | GREEN | EventController, EventService, EventRepository, Money utils | `npm --workspace=backend run test` | 17/17 tests passed | `22d7399` |
| 3 | RED | Booking, concurrency, add-seats & cancellation tests | `npm --workspace=backend run test` | 8/8 new booking tests failed (404) | `a3c3efd` |
| 3 | GREEN | Transactional BookingService, atomic updates & routes | `npm --workspace=backend run test` | 25/25 tests passed | `fdcdb7f` |
| 4 | REFACTOR | Unit tests, realistic seed data & ESLint type cleanup | `npm --workspace=backend run test:coverage` | 29/29 tests passed (90.31% stmts) | `a372838` |
| 5 | Frontend | React + Vite + Tailwind SPA + RTL component tests | `npm --workspace=frontend run test && build` | 3/3 tests passed, 0 lint/type errors | `cebd4ee` |
