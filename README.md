# Interactive Advent Calendar

An illustrated, mobile-friendly Advent calendar built with React, TypeScript, Vite and Supabase. All letters, questions and answers in this repository are fictional demonstration content. No production account, database or deployment is included.

## Features

- 25 animated gifts, original SVG winter scenery, an expressive elf and folding letters.
- Single-answer and ranking quizzes, touch and keyboard controls, server-enforced deadlines.
- A virtual reward budget with idempotent submissions and immutable attempt snapshots.
- Separate player and administrator roles; an editor, isolated preview, progress monitor and audit history.
- Reduced-motion support and responsive layouts.

## Free public demo

[Open the live demo](https://interactive-advent-calendar-demo.vercel.app/)

Run `npm run dev:demo` to explore the calendar without an account or database. All 25 packages are unlocked. Content is fictional, rewards are virtual and each page instance has its own in-memory progress. Refreshing, closing the page or choosing **Ricomincia** discards that progress. The public demo does not connect to Supabase or expose the administration panel; `/admin` also displays the demo.

Build with `npm run build:demo`, then verify with `npm run check:bundle -- --demo`. To test the compiled demo, run `npx playwright test --config playwright.demo.config.ts`.

The public demo intentionally includes fictional answers in the browser; it is a portfolio simulation, not a secure competition. The full authenticated implementation below enforces real rules in PostgreSQL. Vercel is configured to publish the free demo by default, without environment variables. No Supabase project is required for this mode.

## Local database demo

Use Node.js 22.12 or newer:

```sh
npm ci
npm run dev:local
```

Open http://127.0.0.1:5173. The loopback-only demo provides test entrances without passwords. Open /admin and choose **Prova il calendario** to simulate December regardless of the current date. The seeded calendar uses December 2026; the year is editable in the administrator settings. Local progress stays in .local/postgres. Demo authentication is excluded from production builds.

## Verification

```sh
npm test
npm run test:e2e
npm run build
npm run check:bundle
```

Browser tests use Microsoft Edge on Windows. On other platforms install Chromium with `npx playwright install chromium`. Database tests use PGlite with simulated Auth identities; they do not prove contention between independent remote PostgreSQL connections. The browser suite includes session persistence, mobile interactions, authorization and offline recovery.

## Deploy your own instance

1. Create a separate Supabase project. Disable public signup and anonymous sign-ins.
2. Execute supabase/migrations/202611270001_calendar.sql, then supabase/seed.sql once in the SQL Editor.
3. Create two confirmed email/password users in Supabase Auth. Assign player and admin profiles using supabase/create-profiles.sql with their Auth UUIDs.
4. Copy .env.example to .env.local. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (a publishable or legacy anon key). Never use a secret/service-role key in the frontend.
5. Run npm run dev for real Supabase authentication. Configure the same variables on your hosting provider. For an authenticated deployment, change vercel.json buildCommand to `npm run build && npm run check:bundle` (the default publishes the free demo). Deploy only dist.
6. Configure Supabase Auth Site URL for your own deployment and verify both roles before sharing it.

The two placeholder accounts and credentials must be created by each operator. No real credentials are supplied. Example external links use example.org and should be customized.

## Architecture and security

The browser calls restricted PostgreSQL RPC functions. Tables use RLS and direct access is revoked. Each RPC checks the authenticated profile; administrative functions check the admin role. Dates, deadlines, solutions and rewards are enforced in the database. Session tokens persist in IndexedDB; progress is authoritative on the server.

- src/components: calendar scenery, interactions and administration.
- src/services: authenticated API access, session storage and isolated previews.
- supabase: schema and fictional sample data, including server-side solutions.
- tests: database, session and browser regressions.
- scripts: local-only database harness, development server and verification tools.

Dependency and font licenses are collected by the prebuild script. This repository does not include a license grant for the application code; public visibility alone is not an open-source license.
