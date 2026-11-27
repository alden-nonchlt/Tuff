# Karpagam Campus Turf

Mobile app for students of Karpagam Academy of Higher Education to book slots on 3 campus football turfs.

- Booking is **FREE**: no payments, no payment gateway, no receipts.
- Students pick a date + fixed slot; admins manage everything.
- Roles: `student`, `admin`.
- Android first; iOS supported via same Expo codebase; release targets: Google Play Store + Apple App Store.
- Timezone: Asia/Kolkata everywhere.

## Build order

| Phase | Scope | Status |
|---|---|---|
| Phase 1 | `/app` only, Expo + MockApi (device-local data), all student/admin screens, business rules in `src/rules.ts` | In progress |
| Phase 2 | `/server` Java 21 Spring Boot + Postgres + Flyway + JWT + Bucket4j; swap app MockApi for real API | Planned |
| Phase 3 | Deployment, Play Store testing and release | Planned |

## Repo layout

```
/app            Expo (React Native, TypeScript, Expo Router)
/server         Java 21 Spring Boot backend
/deploy         Docker Compose (server + PostgreSQL + Nginx), .env.example
/docs           decisions, API spec, setup notes
/assets         real logo + turf photos (do not generate images)
karpagam-turf.html old design prototype (visual/wording reference only)
stitch_kahe_turf_mobile_app/ Stitch mockup screens (visual reference only)
README.md       this file
AGENTS.md       agent/project instructions
POLICIES.md     business rules source of truth
docs/AUDIT_PROGRESS.md audit and progress log
```

## Architecture guardrails

- App talks to data **only** through `src/services/api.ts` (interface).
- Phase 1 uses MockApi; Phase 2 replaces only that file. Screens never touch storage or HTTP directly.
- Server address comes from one config value: `API_BASE_URL`. Secrets only in `.env`, never in git.
- Business rules live in `src/rules.ts` (app) + server booking service; ALWAYS enforced server-side + DB constraints, not only in the app.
- All times Asia/Kolkata.

## Setup

Prerequisites: Node.js + npm (already installed in this workspace).

```powershell
cd C:\KaheTurf\app
npm install
npx expo start
```

Then press `a` for Android emulator/device or `i` for iOS simulator (Mac).

## Verification

After each step:
- `npx tsc --noEmit` (TypeScript)
- Run unit tests for `src/rules.ts`
- Manual smoke test on Android emulator

No git init, no commits, no pushes — local development only.

## Design

- Green/white premium style (green `#086B3A`, forest `#064B2B`, white, light `#E9F5EC`).
- Rounded cards, bottom tab bar, slot chips, status badges, QR booking pass.
- Sources: `karpagam-turf.html` and `stitch_kahe_turf_mobile_app/` (visual/wording only; ignore payments/prices/fake content).
- Real logo + turf photos from `/assets`. Never generate images.

## Policies

See `POLICIES.md` (business rules source of truth) and `AGENTS.md` (agent instructions).# Tuff
