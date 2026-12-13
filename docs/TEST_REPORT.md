# Test Execution Report — Converge

- **Execution Date**: 2026-12-13
- **Environment**: Windows 11, Node.js v24.17.0, PostgreSQL 17 (persistent local test instance on port 5433)

## Summary

| Suite | Command | Files | Passed | Failed | Status |
|---|---|---|---|---|---|
| Backend Unit & Integration | `npm --workspace=backend run test:coverage` | 4 | 29 | 0 | Passed |
| Frontend Component Tests | `npm --workspace=frontend run test` | 1 | 3 | 0 | Passed |
| End-to-End (Playwright) | `npx playwright test` | 1 | 2 | 0 | Passed |
| Backend Lint & Typecheck | `npm --workspace=backend run lint && npm --workspace=backend run typecheck` | — | — | 0 | Passed |
| Frontend Lint & Typecheck | `npm --workspace=frontend run lint && npm --workspace=frontend run typecheck` | — | — | 0 | Passed |
| Production Builds | `npm run build` | — | — | 0 | Passed |

## Backend Coverage (`vitest --coverage`)
- **Statements**: `90.31%`
- **Branches**: `84.83%`
- **Functions**: `91.22%`
- **Lines**: `90.31%`

## Concurrency Verification
1. **Concurrent Overselling Protection**: 6 simultaneous `POST /api/events/:id/book` requests each requesting 2 tickets against 5 available seats resulted in exactly `2` `201 Created` responses, `4` `409 Conflict` responses, and `1` remaining seat in PostgreSQL.
2. **Concurrent Double-Cancellation Protection**: 3 simultaneous `POST /api/bookings/:id/cancel` requests against a single 5-ticket booking resulted in exactly `1` `200 OK` response, `2` `409 Conflict` responses, and seats restored exactly once (`20/20`).
