# NUR Lingo — Data, Progress, and Account Architecture Inventory

**Branch:** `rebuild/nurlingo-safe-restructure`  
**Scope:** Read-only inspection of the current implementation. This document does not change runtime behavior.

## 1. Confirmed findings

### 1.1 There are multiple lesson/progress models

The repository currently contains at least three distinct concepts:

- `src/lib/lessons/engine.ts` defines a lesson engine with `Unit`, `Lesson`, `Exercise`, `LessonProgress`, and `UnitProgress` types. It also contains a static `UNITS` / `LESSONS` catalogue and lesson lock/unlock helpers.
- `src/lib/lessons/session.ts` stores an active lesson session, mistakes, and attempt counts in browser `localStorage`. The keys are `nur_lesson_session_v1`, `nur_lesson_mistakes_v1`, and `nur_lesson_attempts_v1`. Active sessions expire after 24 hours.
- `src/lib/lessons/session-tracker.ts` provides a separate event-based session model (`correct`, `incorrect`, `revealed`, `hint`) and summary calculations.

These are not interchangeable schemas. A redesign must first identify which routes/components use each model and preserve their existing stored data.

### 1.2 The Supabase client has a silent mock fallback

`src/lib/supabase/client.ts` creates a real Supabase client only when both public environment variables are present. Otherwise it exports a mock object whose reads return empty/null data and whose writes return no meaningful persistence result.

Consequences:
- A successful import of `supabase` does not prove that the database is configured.
- Code using the mock can appear to complete operations while saving nothing.
- `isSupabaseAvailable` and `isSupabaseConfigured` exist, but every call site still needs auditing.

The mock fallback must not be mistaken for working registration, cloud sync, or durable progress storage.

### 1.3 Database types describe intended persistence, not proof of live usage

The typed schema includes `users`, `user_lesson_progress`, `exercise_attempts`, `dictionary_entries`, and `lesson_completions`. The presence of these TypeScript definitions alone does not establish that migrations are deployed, tables are populated, or application routes actually use them.

### 1.4 The package already exposes useful verification commands

Relevant scripts in `package.json` include:
- `npm run type-check`
- `npm run build`
- `npm test`
- `npm run test:lessons`
- `npm run test:audio`
- `npm run test:offline`
- `npm run check:audio`
- `npm run check:i18n`

These should be run at appropriate checkpoints. No claim is made here that they have been executed.

## 2. Architectural risks to resolve before changing behavior

1. **Progress fragmentation:** active sessions, mistakes, event summaries, lesson completion, and unit progress may be represented separately.
2. **Device-only data:** localStorage-based progress is browser/device scoped and is not automatically linked to a user account.
3. **Expiry semantics:** the active session expires after 24 hours, while completed learning progress should remain available. These must be kept separate.
4. **Silent persistence failure:** the Supabase mock can mask missing environment configuration.
5. **Legacy compatibility:** existing localStorage keys and any existing cloud rows must be migrated or read compatibly; never clear them as part of a UI rebuild.
6. **Rewards integrity:** HAYQ/seed totals should not be recalculated or awarded differently until all reward-producing call sites and persistence paths are mapped.

## 3. Safe target approach

### Phase A — Finish the inventory
- Map all reads/writes of the three localStorage keys.
- Map all lesson completion and progress stores.
- Identify all auth/session routes and every Supabase call site.
- Inspect database migrations and RLS policies.
- Inventory the six language directions and how each route selects its pair.
- Record content/audio counts and stable IDs before changing loaders.

### Phase B — Introduce compatibility boundaries
- Define one canonical account/preferences model and one canonical progress model.
- Keep legacy adapters for existing localStorage formats.
- Separate temporary active-session state from durable lesson progress.
- Make unavailable cloud persistence explicit instead of silently reporting success.
- Preserve all existing content IDs and audio mappings.

### Phase C — Rebuild the user experience incrementally
- Add the agreed two-world landing structure.
- Keep the three learning systems distinct: core vocabulary, everyday communication, and grammar.
- Preserve current routes as compatibility destinations while navigation is migrated.
- Add access-tier presentation only after the actual guest/free/premium enforcement model is verified.

### Phase D — Verification and handoff
- Run type-check, tests, audio checks, i18n checks, and production build.
- Compare content/audio inventories before and after.
- Provide the branch ZIP only with a clear statement of what is implemented and what remains unverified.

## 4. Explicit non-changes

This inventory commit:
- does not change application source code;
- does not alter `main` or the production deployment;
- does not delete or rename routes, content, audio, localStorage keys, or database tables;
- does not claim that authentication, subscriptions, cloud progress sync, or automated tests are working.

## 5. Next inspection targets

The next source-level pass should trace actual consumers of:
- `src/lib/lessons/session.ts`
- `src/lib/lessons/session-tracker.ts`
- `src/lib/lessons/engine.ts`
- `src/lib/supabase/client.ts`
- onboarding and language-pair selection
- subscription/access checks, if present

Only after those call sites are mapped should a shared progress/auth abstraction be implemented.
