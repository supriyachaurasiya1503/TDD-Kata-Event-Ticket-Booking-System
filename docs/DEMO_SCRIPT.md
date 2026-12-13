# Demo Script — Converge

1. Start local PostgreSQL (`npm run db:local`), run `npm run db:migrate` and `npm run db:seed`.
2. Start backend & frontend (`npm run dev`).
3. Open `http://localhost:5173/login`, click **Fill Customer Demo**, and sign in as `alex@converge.app`.
4. Browse upcoming events, filter by category (`Conference`) or search by name (`FutureTech`).
5. Click **Book Tickets** on an upcoming event, select 2 tickets, and confirm booking.
6. Navigate to **My Bookings**, verify historical total and **CONFIRMED** status, then click **Cancel Booking** and confirm to see seat restoration.
7. Sign out, sign in via **Fill Admin Demo** (`admin@converge.app`), open **Admin Dashboard**, create a new event, add 25 seats, and demonstrate non-admin 403 protection.
