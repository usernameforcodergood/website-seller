# Website Seller

A private tool for selling simple websites to local businesses that don't have one.

1. **Find**: search an area for businesses in a category (cafés, salons, rooms to let…) that have no website listed, using OpenStreetMap (free) or Google Places (paid, optional).
2. **Write**: for each lead, Claude drafts a short personal message and the copy for a demo website. You read and edit it.
3. **Send**: press **Send email** on a lead (one lead per click, with a confirm step), or contact them another way and mark it sent.
4. **Replies**: mark who answered, then won or lost.

Each lead gets a demo site at `/s/<name>-<random>` built from one template. Demos show a "not published" banner and are hidden from search engines until you mark them published.

The dashboard counts **Found → Written → Sent → Replies**.

## Email sending

Set the `SMTP_*` and `MAIL_FROM` variables to turn on one-click sending. The safeguards:

- **One lead per click**, with a confirm step. There is no bulk send, queue or scheduler.
- **Daily cap** (`DAILY_SEND_LIMIT`, default 20, rolling 24 hours). It protects your domain's reputation as much as anything.
- **No double sends.** A lead is claimed atomically before sending. Sending again needs a deliberate Reset.
- **Do not contact.** One button blocks a lead from ever being emailed again. Use it the moment someone says no.
- A `List-Unsubscribe` header points at your reply address.
- Every attempt is logged (`email_sends`) with the server's answer. A failed send puts the lead back so you can retry.

Legal note: Greek law 3471/2006 (Art. 11, which implements the EU ePrivacy Directive) generally requires prior consent for unsolicited marketing email, and the Hellenic DPA fines for it. Personalised one-to-one messages to a business's published contact address are lower risk than bulk mail, but they aren't automatically exempt. Check before you scale this up.

## Stack

- Next.js 16 (App Router, Cache Components, Server Actions), TypeScript, Tailwind CSS 4
- PostgreSQL with Drizzle ORM. Locally, it uses an embedded [PGlite](https://pglite.dev) database in `./.data`, so you don't need to install Postgres.
- Single-admin auth: scrypt password hash in an env var, plus an encrypted httpOnly session cookie (iron-session)
- Claude API (`@anthropic-ai/sdk`) for drafts, with structured output
- Nodemailer over SMTP for one-click sending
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

To get AI drafts, add `ANTHROPIC_API_KEY` from https://platform.claude.com. Without it, everything else still works and you write the messages by hand.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` / `npm run typecheck` / `npm test` | Checks |
| `npm run db:generate` | Create a migration after changing `src/lib/db/schema.ts` |
| `npm run db:migrate` | Apply migrations (to `DATABASE_URL`, or to local PGlite) |
| `npm run hash-password -- '<pw>'` | Print an `ADMIN_PASSWORD_HASH` value |

## Deploying (Vercel + Neon or Supabase)

1. Create a Postgres database and set `DATABASE_URL`. Run `DATABASE_URL=... npm run db:migrate` once from your machine.
2. In the Vercel project, set `SESSION_SECRET`, `ADMIN_PASSWORD_HASH`, `PUBLIC_BASE_URL`, `SELLER_NAME`, and optionally `ANTHROPIC_API_KEY` and `GOOGLE_PLACES_API_KEY`.
3. Deploy.

**This repository is public.** Secrets go in `.env.local` (gitignored) and in your host's environment settings. Never commit them.

## Project layout

```
src/
  app/
    admin/            dashboard, leads list, lead detail, server actions
    login/            sign-in page and actions
    s/[slug]/         public demo site
  components/         admin UI and the demo site template
  lib/
    auth/             password hashing, session cookie, requireAdmin(), rate limiter
    db/               Drizzle schema and client
    leads/            categories, finder, OpenStreetMap and Google Places providers
    ai/pitch.ts       Claude draft for the message and site copy
    sites/content.ts  site content schema, defaults, Greek-aware slugs
    data.ts           read queries
scripts/              migrate, seed, hash-password
drizzle/              SQL migrations
tests/                unit tests
```

## Known limits

- OpenStreetMap coverage in Greece is uneven. A missing website tag doesn't prove a business has no site, so check before you pitch (the lead page links to a web search).
- The login rate limiter is in memory, per server instance. On serverless hosting, move it to Redis or Upstash if brute-force protection matters.
- Google Places is billed per request, and its terms limit how long you may store Places content. Read them before you rely on it.
- Demo sites live on this app's domain. Moving a paying customer to their own domain is a manual step for now.
