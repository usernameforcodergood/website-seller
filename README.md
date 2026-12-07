# Website Seller: Shop Finder

A private tool that finds local businesses that don't have a website yet, so you can offer to build one.

1. **Search** an area for a category (cafés and restaurants, hair and beauty, shops, rooms to let, trades) using OpenStreetMap (free) or Google Places (paid, optional).
2. Only businesses with **no website listed** are kept, with name, type, address, phone, email, Instagram/Facebook and opening hours where the map has them.
3. **Filter** by category, area, contact details or free text. **Dismiss** the ones that turn out to have a site. **Export to CSV** for calling or a spreadsheet.

Map data is incomplete, especially in Greece. "No website listed" is a lead, not proof. Each lead has a **Search web** link for checking before you contact anyone.

## Stack

- Next.js 16 (App Router, Cache Components, Server Actions), TypeScript, Tailwind CSS 4
- PostgreSQL with Drizzle ORM. Locally, it uses an embedded [PGlite](https://pglite.dev) database in `./.data`, so you don't need to install Postgres.
- Single-admin auth: scrypt password hash in an env var, plus an encrypted httpOnly session cookie (iron-session) and a rate-limited login
- Vitest for unit tests

## Getting started

```bash
npm install
cp .env.example .env.local
npm run hash-password -- 'a long password you will remember'   # paste into ADMIN_PASSWORD_HASH
openssl rand -base64 48                                         # paste into SESSION_SECRET
npm run db:migrate
npm run db:seed        # optional: 3 fake sample leads, local database only
npm run dev
```

Open http://localhost:3000/admin.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` / `npm run typecheck` / `npm test` | Checks |
| `npm run db:generate` | Create a migration after changing `src/lib/db/schema.ts` |
| `npm run db:migrate` | Apply migrations (to `DATABASE_URL`, or to local PGlite) |
| `npm run hash-password -- '<pw>'` | Print an `ADMIN_PASSWORD_HASH` value |

## CSV export

The **Export CSV** button exports every lead that matches the current filters. The file starts with a UTF-8 BOM so Excel shows Greek correctly. Any cell starting with `=`, `+`, `-` or `@` gets a leading `'` so a spreadsheet can't run it as a formula. That includes phone numbers like `'+30 2310…`, so remove the apostrophe if you paste them somewhere else.

## Deploying (Vercel + Neon or Supabase)

1. Create a Postgres database and set `DATABASE_URL`. Run `DATABASE_URL=... npm run db:migrate` once from your machine.
2. In the Vercel project, set `SESSION_SECRET`, `ADMIN_PASSWORD_HASH`, and optionally `GOOGLE_PLACES_API_KEY` and `OSM_USER_AGENT`.
3. Deploy.

**This repository is public.** Secrets go in `.env.local` (gitignored) and in your host's environment settings. Never commit them.

## Project layout

```
src/
  app/
    admin/                 dashboard + finder, leads list, lead page, server actions
    admin/leads/export/    CSV download
    login/                 sign-in page and actions
  components/admin/        finder form
  lib/
    auth/                  password hashing, session cookie, requireAdmin(), rate limiter
    db/                    Drizzle schema and client
    leads/                 categories, finder, OSM + Google providers, CSV, map/search links
    data.ts                read queries and list filters
scripts/                   migrate, seed, hash-password
drizzle/                   SQL migrations
tests/                     unit tests
```

## Known limits

- OpenStreetMap's public Overpass servers are often busy. The finder falls back to mirrors, but a search can still fail. Try again or use a smaller radius.
- The login rate limiter is in memory, per server instance.
- Google Places is billed per request, and its terms limit how long you may store Places content. Read them before you rely on it.
