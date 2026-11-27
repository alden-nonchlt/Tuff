# /app — Karpagam Campus Turf (Expo + React Native)

Android + iOS mobile app for booking campus football turf slots. Built with Expo SDK 58, TypeScript, Expo Router.

## Phase 1 status (current)

MockApi-backed, device-local data. All business rules enforced in `src/rules.ts`. Swap `MockApi` for the real HTTP API in Phase 2 — screens do not change.

## Folder layout

```text
/app/
  app/              Expo Router routes (screens) — to be built in Step 4+
  assets/           App icon, splash, adaptive icon (Expo defaults; replace with /assets media)
  src/
    components/     Reusable UI (cards, chips, badges, QR pass) — to be built
    config.ts       API_BASE_URL, ALLOWED_EMAIL_DOMAIN, DEFAULT_SETTINGS, DEFAULT_SLOTS, DEFAULT_TURFS, TEST_ACCOUNTS
    types/          User, Turf, SlotTemplate, Booking, Settings, BlockedSlot, AuditLog, Notification
    rules.ts        ALL business rules (pure, Asia/Kolkata) — single source of truth on client
    utils/date.ts   Asia/Kolkata date/time helpers (UTC+5:30, no DST)
    services/
      api.ts        API interface — screens import ONLY from here
      storage.ts    AsyncStorage wrapper (MockApi only)
      mockApi.ts    Phase 1 implementation; enforces rules.ts, persists via storage.ts
  run-tests.ts      Test runner entry
  tsconfig.test.json Test compilation config
  package.json      Expo 58 + date-fns + async-storage + TypeScript
  tsconfig.json     Project TS config
  app.json          Expo app config (name, slug, plugins, permissions)
```

## Commands (run from `C:\KaheTurf\app`)

```powershell
# TypeScript type check
npm run typecheck

# Unit tests for business rules (27 tests)
npm test

# Start Expo dev server
npm start          # or: node node_modules/expo/bin/cli start
npm run android    # Android
npm run ios        # iOS (Mac only)
npm run web        # Web
```

## Libraries added

| Package | Purpose |
|---|---|
| `expo` ~58.1.0 | Core Expo framework (SDK 58) |
| `react-native` 0.88.1 | React Native runtime |
| `date-fns` ^4.4.0 | Date utility functions |
| `date-fns-tz` ^3.2.0 | Timezone helpers (Asia/Kolkata) |
| `@react-native-async-storage/async-storage` ^3.1.1 | Device-local storage (MockApi only) |

## Architecture guardrails

- Screens import data ONLY from `src/services/api.ts` — never storage/HTTP directly.
- Phase 1 = MockApi; Phase 2 replaces mockApi.ts with an HTTP client. Screens unchanged.
- `API_BASE_URL` and `ALLOWED_EMAIL_DOMAIN` in `src/config.ts`; secrets in `.env` only.
- Business rules in `src/rules.ts`; enforced server-side + DB constraints in Phase 2.
- All times Asia/Kolkata.

## Design

- Green/white premium style (green `#086B3A`, forest `#064B2B`, white, light `#E9F5EC`).
- Sources: `karpagam-turf.html` and Stitch mockups (visual/wording only; ignore payments/prices).
- Real logo + turf photos from `/assets`. Never generate images.

## Test accounts (Phase 1)

| Email | Role |
|---|---|
| student1@karpagam.edu.in | student |
| student2@karpagam.edu.in | student |
| admin@karpagam.edu.in | admin |

Any password works in Phase 1. `ALLOWED_EMAIL_DOMAIN` placeholder: `karpagam.edu.in`.
