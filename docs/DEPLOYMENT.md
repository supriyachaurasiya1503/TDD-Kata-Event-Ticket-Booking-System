# Deployment Guide — Converge

This repository is pre-configured for **free-tier** cloud deployment using **Vercel** (Frontend SPA), **Render** (Backend Express API), and **Render Managed PostgreSQL / Neon** (Persistent Database).

## 1. Database (Neon or Render PostgreSQL)
- Create a PostgreSQL 16/17 database and copy its `DATABASE_URL` (`postgresql://...?sslmode=require`).

## 2. Backend API (Render)
The root `render.yaml` Blueprint configures:
- **Root Directory**: `backend`
- **Build Command**: `npm install && npx prisma generate && npm run build`
- **Start Command**: `npx prisma migrate deploy && npm run start`
- **Health Check Path**: `/api/health`
- **Environment Variables**:
  - `NODE_ENV=production`
  - `DATABASE_URL=<production-postgres-connection-string>`
  - `JWT_SECRET=<strong-random-32+-char-secret>`
  - `JWT_EXPIRES_IN=1d`
  - `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`

After first deploy, optionally run the seed script once from Render Shell (`npm run db:seed`) or register a new customer directly from the UI.

## 3. Frontend SPA (Vercel)
- Import `supriyachaurasiya1503/TDD-Kata-Event-Ticket-Booking-System` into Vercel.
- **Root Directory**: `frontend`
- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **SPA Fallback**: Configured in `frontend/vercel.json` (`/(.*) -> /index.html`).
- **Environment Variable**:
  - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
