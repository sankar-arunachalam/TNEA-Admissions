# ValarHub — Box Turf Booking & Management

A professional, mobile-first booking and management platform for **ValarHub** box
turf in **Tirunelveli, Tamil Nadu**. Customers book Cricket/Football slots and pay
online; owner and staff manage the ground, pricing, payments and reports.

> This app lives in the `valarhub/` subdirectory and is independent from the
> repository's existing TNEA College Finder project at the repo root.

## Features

### Customer (mobile-first PWA)
- Bilingual UI — **English / தமிழ்**
- Pick sport (Cricket / Football) → date → **live slot availability**
- **Shared-ground logic** — one pitch, so booking either sport blocks the slot for both
- Temporary **slot hold (8 min)** while paying, so slots aren't double-booked
- Phone **OTP** verification (demo code shown on screen)
- **Flexible payments** — Full / Advance / Pay-at-venue depending on the slot rule
- Booking confirmation, invoice amounts, WhatsApp share, directions
- **My bookings** lookup by phone + self-service cancellation (policy-based refund)

### Owner dashboard
- KPI dashboard — bookings, revenue collected, balance due, occupancy
- **Calendar** — per-day slot board; create walk-in/phone bookings or block slots
- **Bookings** — full list with cancel + refund
- **Pricing rules** — per sport, weekday/weekend, hour window, price, payment mode, advance
- **Reports** — daily revenue & occupancy bars, peak-hour analysis

### Staff mode
- Today's board, **check-in**, **collect balance** (cash/UPI), complete / no-show
- Quick **walk-in** booking

### System
- Double-booking protection at the data layer + transactional confirmation
- Payment gateway **abstraction**: `mock` for dev, **Razorpay** adapter for production
- Notifications stub (logs to DB) — swap in WhatsApp Business API / SMS
- Audit log for staff actions

## Tech stack

- **Next.js 16** (App Router) + **TypeScript** + **Tailwind CSS v4**
- **Prisma** ORM + **SQLite** (dev) — switch to PostgreSQL for production
- Cookie-based sessions (HMAC-signed) for owner/staff

## Getting started

```bash
cd valarhub
npm install
cp .env.example .env        # adjust if needed
npm run db:push             # create the SQLite schema
npm run db:seed             # seed venue, ground, pricing, logins
npm run dev                 # http://localhost:3000
```

Demo logins (change before any real deployment):

| Role  | URL            | Username | Password      |
|-------|----------------|----------|---------------|
| Owner | `/owner/login` | `owner`  | `valarhub123` |
| Staff | `/staff`       | `staff`  | `staff123`    |

## Environment variables

See `.env.example`. Key ones:

- `DATABASE_URL` — SQLite file (dev) or PostgreSQL URL (prod)
- `PAYMENT_GATEWAY` — `mock` (dev) or `razorpay` (prod, needs `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET`)
- `NOTIFY_CHANNEL` — `log` (dev) or wire a real provider in `src/lib/notify.ts`
- `SESSION_SECRET` — signs sessions and mock payment signatures

## Going to production

1. **Database** — point `DATABASE_URL` at PostgreSQL and change the datasource
   `provider` to `postgresql` in `prisma/schema.prisma`, then run migrations.
2. **Payments** — set `PAYMENT_GATEWAY=razorpay` and add your keys. The Razorpay
   Orders + signature verification is already implemented in
   `src/lib/payments/razorpay.ts`.
3. **Notifications** — implement the real send in `src/lib/notify.ts` (WhatsApp
   Cloud API / MSG91 / Twilio) and the OTP delivery in `src/lib/otp.ts`.
4. **Auth** — replace the demo password hashing with a proper auth provider.
5. **Native apps** — the same API backs a future React Native/Expo or Flutter app.

## Data model (Prisma)

`Venue → Ground` (shared) · `PricingRule` · `Booking` (+ `activeSlotKey` slot guard) ·
`SlotHold` · `Customer` · `Payment` · `Refund` · `StaffUser` · `AuditEvent` ·
`NotificationLog`.

## Project layout

```
valarhub/
├── prisma/
│   ├── schema.prisma        # data model
│   └── seed.ts              # ValarHub venue, ground, pricing, logins
├── src/
│   ├── app/
│   │   ├── page.tsx         # customer home
│   │   ├── book/            # booking flow
│   │   ├── booking/[ref]/   # confirmation / lookup
│   │   ├── my-bookings/     # phone lookup
│   │   ├── owner/           # owner dashboard (guarded)
│   │   ├── staff/           # staff mode (guarded)
│   │   ├── api/             # availability, hold, checkout, confirm, otp, …
│   │   └── admin-actions.ts # server actions for admin
│   ├── components/          # LangProvider, TopBar, AdminNav
│   └── lib/                 # engine: availability, booking, pricing, payments, auth…
└── public/                  # PWA manifest + icon
```
