# Booking System

A **Turborepo** monorepo: a **Next.js (App Router)** UI and **NestJS** REST API for session booking, backed by **PostgreSQL** via **Drizzle ORM**. Request bodies and shared types are validated with **Zod**; the web app uses **Tailwind CSS**.

---

## Architecture overview

| Layer | Technology | Location |
|--------|------------|----------|
| Monorepo | [Turborepo](https://turbo.build/) | Root `turbo.json`, npm workspaces |
| Frontend | [Next.js 16](https://nextjs.org/) App Router | `apps/web` |
| Backend | [NestJS 11](https://nestjs.com/) | `apps/api` |
| ORM | [Drizzle ORM](https://orm.drizzle.team/) | `apps/api/src/db` |
| Schema / validation | [Zod](https://zod.dev/) | `packages/shared` |
| Styling | [Tailwind CSS](https://tailwindcss.com/) | `apps/web` |

### Packages (`packages/`)

- **`@repo/shared`**: `BookingSchema`, `SessionSchema`, demo user `SEED_DEMO_USER_ID`; plus **Istanbul (`Europe/Istanbul`)** date/time helpers for booking rules (`getIstanbulYmd`, `getIstanbulHour`, available-slot filtering, etc.).
- **`@repo/ui`**, **`@repo/eslint-config`**, **`@repo/typescript-config`**: Shared UI and tooling.

### Apps (`apps/`)

- **`web`**: Profile and booking UI (Tailwind). The API base URL is currently hardcoded in `BookingWidget` as `http://127.0.0.1:3001`.
- **`api`**: `GET /bookings/available`, `POST /bookings`; CORS allows `http://localhost:3000` and `http://127.0.0.1:3000`; listens on port **3001** (`apps/api/src/main.ts`).
- **`docs`**: Sample documentation app (Next.js); runs on port **3002** with `npm run dev` (avoids clashing with `api` on 3001).

---

## Requirements

- **Node.js** ≥ 18  
- **npm** (`packageManager` is pinned in the repo)  
- **PostgreSQL** (cloud: [Neon](https://neon.tech/) recommended; or local Postgres)

---

## Setup

```bash
git clone <repository-url> booking-system
cd booking-system
npm install
```

Run all apps in development:

```bash
npm run dev
```

A single app:

```bash
npx turbo dev --filter=web
npx turbo dev --filter=api
npx turbo dev --filter=docs
```

If port **3001** is still in use when restarting `api`: `npm run kill-port --workspace=api`.

---

## Database setup (Neon or local Postgres)

### 1. Database and connection string

1. Create a project on [Neon](https://neon.tech/) or run Postgres locally.  
2. Obtain a **connection string** (e.g. `postgresql://user:pass@host/db?sslmode=require`).

### 2. Environment variables

The repo has a root `.env.example`. Create `apps/api/.env`:

```bash
cp .env.example apps/api/.env
# Edit DATABASE_URL in apps/api/.env if needed
```

Example `apps/api/.env`:

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DB?sslmode=require
```

> Never commit real secrets; `.env` is listed in `.gitignore`.

### 3. Apply schema (Drizzle push)

From the API package:

```bash
cd apps/api
npx drizzle-kit push
```

This creates or updates tables (`users`, `sessions`, `bookings`) from `drizzle.config.ts` and `src/db/schema.ts`.

### 4. Demo user (seed)

Bookings need a valid `userId` foreign key. Seed a fixed demo user:

```bash
cd apps/api
npm run seed
```

The output shows `SEED_DEMO_USER_ID`; that UUID is **defined in `@repo/shared`** and `BookingWidget` uses the same value. Re-running the seed with the same `id` uses `onConflictDoNothing` to avoid duplicate errors.

**Order of operations:**

1. `apps/api/.env` → `DATABASE_URL`  
2. `npx drizzle-kit push` (from `apps/api`)  
3. `npm run seed` (from `apps/api`)

---

## API reference

Base URL: `http://localhost:3001` or `http://127.0.0.1:3001`.

### `GET /bookings/available`

Returns **available** time slots for a given day (standard one-hour slots 09:00–16:00, minus slots already stored in the database).

**Business rules (date/time):** “Today” and “past hour” use the **`Europe/Istanbul`** time zone. If the requested date is **today** in Istanbul, only slots with an hour **strictly greater than** the current Istanbul hour are returned (e.g. at 20:00, 09:00–20:00 are not returned). **`POST /bookings`** rejects a past calendar day or, for **today** in Istanbul, a past or current slot hour (`400`). The web app does not request availability for past days and disables past slots for today.

| Parameter | Location | Required | Description |
|-----------|----------|----------|-------------|
| `date` | Query | Yes | `YYYY-MM-DD` |

**Example:** `GET /bookings/available?date=2026-04-07`

**Success:** `200 OK`, body: `string[]` (e.g. `["11:00","12:00",...]`).

### `POST /bookings`

Creates a booking. The body is validated with **Zod `BookingSchema`**.

| Field | Type | Description |
|-------|------|-------------|
| `userId` | string (UUID) | Valid `users.id` (after seed, use `SEED_DEMO_USER_ID` for demos) |
| `date` | string / date | ISO or any format accepted by `BookingSchema` |
| `timeSlot` | string | e.g. `09:00` |

**Example body:**

```json
{
  "userId": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
  "date": "2026-04-07",
  "timeSlot": "10:00"
}
```

**Success:** `201` / created row (per Nest defaults).  
**Conflict:** If a row exists for the same `date` + `timeSlot`, `409 Conflict` — API message (Turkish): `Bu seans zaten dolu`.  
**Validation / business rule:** `400 Bad Request` — e.g. past calendar day or (for **today** in Istanbul) a **past or current** slot hour.

**Note:** Past days and past slots for “today” (Istanbul) are blocked in both the API and the web app.

---

## Tests

API unit tests use **Jest**; Drizzle’s **`../db` module is mocked** inside `BookingsService` (including double-booking, past date/hour, and Istanbul “today” slot filtering).

```bash
npm run test --workspace=api
```

From the monorepo root:

```bash
npm test
```

---

## Other commands

| Command | Description |
|---------|-------------|
| `npm run build` | `turbo run build` across packages |
| `npm run lint` | ESLint |
| `npm run check-types` | TypeScript check |
| `npm run db:studio --workspace=api` | Drizzle Studio |

---

## Delivery checklist

- [x] Turborepo + Next.js + NestJS + Drizzle + Zod + Tailwind  
- [x] Neon / Postgres via `DATABASE_URL`  
- [x] Schema and demo user via `drizzle-kit push` and `npm run seed`  
- [x] Documented API endpoints and demo user id  
- [x] `BookingsService` unit tests (mocked DB; double booking, past day/hour, Istanbul today filter)

---

## License

Private / case-study project — add a license per your organization’s policy.
