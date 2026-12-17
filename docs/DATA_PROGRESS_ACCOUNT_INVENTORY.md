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


## 6. Follow-up source inspection — confirmed API and persistence boundaries

Inspected on the rebuild branch at commit `bcb0abeaf02402c8c38ea67be25ac56d7fe35de5`:

### 6.1 `src/app/api/lesson/route.ts` is not a progress persistence endpoint today

- `GET` returns the static lesson/unit catalogue and lesson data from `src/lib/lessons/engine.ts`.
- `POST` validates that a lesson exists, calculates a score from the submitted counts, and returns a completion/review status plus reward/level information.
- The inspected `POST` handler does not write to Supabase, a database, or another durable store.
- It trusts client-submitted `hayqEarned`, `correctAnswers`, and `totalAnswers` for its response calculation. This is not sufficient as a trusted reward or premium-entitlement authority.

**Implication:** a successful response from this endpoint must not be interpreted as saved account progress or secured HAYQ credit.

### 6.2 The Supabase fallback can acknowledge writes without saving

The mock in `src/lib/supabase/client.ts` returns placeholder results for `insert`, `update`, `delete`, and `upsert`. It does not persist data. It also returns empty/null results for reads.

**Implication:** before any account or cloud-progress feature is presented as active, the application must expose configuration/persistence status and handle the unavailable case explicitly. Do not silently treat mock responses as successful persistence.

### 6.3 `/api/credits` is a WAV-provider balance proxy, not a learner wallet

The inspected `src/app/api/credits/route.ts` calls WAV's `/get_credits/` endpoint using the server-side `WAV_ACCESS_TOKEN`. It returns `credits: null` when the token is missing or the upstream call fails. This endpoint does not implement NUR learner rewards, HAYQ balances, subscription billing, or user entitlements.

### 6.4 The three local session keys have different data responsibilities

The inspected `src/lib/lessons/session.ts` confirms:
- `nur_lesson_session_v1`: one active session object, including lesson ID, language pair, current step, totals, earned amount, correct count, and timestamps.
- `nur_lesson_mistakes_v1`: mistakes grouped by lesson ID, including the exercise payload and attempt/reveal metadata.
- `nur_lesson_attempts_v1`: question-ID keyed attempt counters.

The 24-hour expiry applies to the active session object. It must not be applied to completed lesson history or durable progress. Existing keys must remain readable during any future migration.

### 6.5 The event tracker is a separate in-memory model

The inspected `src/lib/lessons/session-tracker.ts` creates session objects and appends timestamped events in memory. The file itself does not persist these events to localStorage or Supabase. Its summary function derives attempted/correct/incorrect/revealed/hint counts from the event sequence.

**Implication:** it is an analytics/session calculation helper, not proof of durable learner progress.

## 7. Current status of this inspection

- Source files above were fetched from the rebuild branch and read.
- A complete caller-level map of every import/use of these APIs and keys is **not yet complete**.
- The hosted Supabase schema, live RLS policies, and production environment variables cannot be established from these source files alone.
- No runtime tests, TypeScript check, or production build have been run as part of this inspection.
- No application source behavior was changed by this follow-up.


## 8. Reward and completion call-site findings

Additional source inspection covered `src/lib/rewards/seeds.ts`, `src/app/learn/page.tsx`, and `src/app/world/page.tsx`.

### 8.1 A fourth durable localStorage model exists: rewards

`src/lib/rewards/seeds.ts` persists the main reward object under `nur_lingo_seeds_v4`. It includes:
- HAYQ and seed totals;
- per-lesson crown levels;
- streak, streak freeze, max streak, and activity dates;
- hearts and recovery timestamp;
- daily goal, daily activity, and claimed-goal dates;
- XP/level and achievements.

Daily XP and quests use additional keys:
- `nur_daily_xp`
- `nur_daily_xp_date`
- `nur_daily_quests`

These keys and their nested data must be treated as user data. A progress migration must read and preserve them; do not reset or rename them casually.

### 8.2 World progress is inferred from crown records

`src/app/world/page.tsx` counts a lesson as completed when `rewards.crowns[lessonId] > 0`. Unit completion and overall progress are also derived from these crown values. There is no separate completion ledger in this inspected path.

### 8.3 Lesson completion updates rewards locally, then attempts a cloud write

`src/app/learn/page.tsx` completion handler:
- calculates a HAYQ bonus from the local exercise stats;
- calls `addRewards(...)`;
- calls `saveCrownLevel(lesson.id, sessionLevel)`;
- updates the local quest counter;
- calls `saveCompletionToSupabase(...)` inside a swallowed try/catch;
- clears mistakes and marks the UI complete.

This means local rewards/crowns are the current visible progress source in this path. The Supabase completion write is a separate best-effort operation; its failure is not surfaced in this handler.

### 8.4 Development unlock flag can mutate visible progress

`src/app/world/page.tsx` reads `nurlingo_unlock_all`. When enabled, the handler writes crown level 3 for the first ten `w1_lN` lesson IDs into the same rewards object used for visible completion statistics.

This is a development/unlock mechanism, not a safe premium-entitlement system. It must not be repurposed as production access control. Any future removal or replacement must account for users who may already have this flag/data in their browser.

### 8.5 Reward integrity requires a server-side design before account/premium launch

The current browser reward model is useful for local/offline experience, but client-controlled localStorage and client-submitted completion stats are not authoritative. The eventual account model should:
- preserve offline/local progress and reconcile it safely;
- verify lesson completion and reward rules server-side before granting account-level value;
- prevent duplicate reward claims and replay;
- keep paid entitlement checks server-side;
- never let a local unlock flag grant premium access.

No reward algorithm, storage key, or production access rule was changed in this inspection.


## 9. Additional local learning and dictionary data stores

Further inspection of the grammar, adaptive mastery, curriculum, and personal dictionary pages identified additional browser data that must be included in any migration inventory.

### 9.1 Grammar completion markers

`src/app/grammar/page.tsx` uses:
- `nur-grammar-studied-v1`: an array of studied grammar unit IDs.

The grammar page loads this array and writes it when a study unit is completed. This is distinct from the lesson crown model and from adaptive mastery. Do not infer that a grammar unit was mastered merely because it appears in this studied-ID list.

### 9.2 Adaptive spaced-repetition state

`src/lib/adaptive/mastery.ts` uses:
- `nur_mastery`: a map keyed by word ID, containing level, next review timestamp, last score, and interval days.

The grammar page also imports the mastery helper. This store is shared adaptive learning state and should retain its stable word/unit IDs during any migration.

### 9.3 Curriculum progress and preferences

`src/app/curriculum/page.tsx` defines:
- `nurlingo_lesson_progress`
- `nurlingo_curriculum_view`
- `nurlingo_curriculum_favorites`
- `nurlingo_curriculum_expanded`

The inspected page loads lesson progress and view/favorites/expanded-world preferences. In the inspected source range, view/favorites/expanded preferences are written back. The lesson-progress key is read, but a corresponding write was not identified in this page inspection; its other writers/readers still need tracing before migration.

### 9.4 Personal dictionary and preferences

`src/app/user-dictionary/page.tsx` defines:
- `nurlingo_user_dictionary`
- `nurlingo_user_manifest`
- `nurlingo_dictionary_backup`
- `nurlingo_user_favorites`
- `nurlingo_selected_voice`

The inspected page loads personal words and favorites from localStorage and writes user-word/favorite updates locally. The manifest and backup keys are defined but their full usage has not yet been traced. The personal dictionary page currently falls back to bundled JSON when no saved user-word array is available. This fallback behavior must be preserved when designing a cloud sync layer.

### 9.5 Broader migration inventory — confirmed keys so far

**Lesson session and attempts**
- `nur_lesson_session_v1`
- `nur_lesson_mistakes_v1`
- `nur_lesson_attempts_v1`

**Rewards and quests**
- `nur_lingo_seeds_v4`
- `nur_daily_xp`
- `nur_daily_xp_date`
- `nur_daily_quests`

**Device and completion sync**
- `nur_device_id`
- Supabase table `lesson_completions`, unique by `device_id, lesson_id`

**Grammar and adaptive mastery**
- `nur-grammar-studied-v1`
- `nur_mastery`

**Curriculum**
- `nurlingo_lesson_progress`
- `nurlingo_curriculum_view`
- `nurlingo_curriculum_favorites`
- `nurlingo_curriculum_expanded`

**Personal dictionary**
- `nurlingo_user_dictionary`
- `nurlingo_user_manifest`
- `nurlingo_dictionary_backup`
- `nurlingo_user_favorites`
- `nurlingo_selected_voice`

This is a confirmed inventory of keys encountered in the inspected source files, not yet a claim that every key has been exhaustively traced across the entire repository. No keys have been renamed, deleted, or migrated.

## Follow-up caller audit — additional findings

### Cloud persistence and dictionary admin
- The learning completion writer is in `src/app/learn/page.tsx`; it upserts `lesson_completions` using `nur_device_id` and the conflict target `device_id,lesson_id`. This is device-level telemetry/progress, not verified account progress. The caller now skips the write when the real Supabase client is unavailable.
- The checked-in lesson-completion RLS policies still allow anonymous/authenticated SELECT, INSERT, and UPDATE with broad `true` predicates. This table must not be treated as private account storage.
- `src/app/admin/dictionary/page.tsx` loads and writes `dictionary_entries` when its local configuration check passes; it also stores user-added entries and a manifest locally. Its current configuration check inspects the public URL but does not establish authenticated administrator identity.
- The checked-in `dictionary_entries` migration allows broad anonymous/authenticated INSERT, UPDATE, and DELETE policies. A public route plus these policies is not an admin authorization boundary. Before using this as a managed dictionary backend, verify the live project and replace this with a reviewed authenticated-admin policy. No migration was changed.
- `src/lib/supabase/server.ts` constructs a server client from public environment variables and exposes a service-role client helper. The helper's existence does not prove it is used or that the deployed service-role secret is configured. Never expose the service-role key to browser code.

### Dictionary and recording storage
- The personal dictionary page declares `nurlingo_user_manifest` and `nurlingo_dictionary_backup`; the inspected page uses the main words/favorites/voice keys, but no read/write caller for the manifest or backup was confirmed there. The admin dictionary page does write the manifest.
- `src/lib/dictionary.ts` and `src/lib/hooks/useAudioRecorder.ts` both use `userAudioRecordings`. The library explicitly documents a prior key mismatch and currently points at the recorder's key.
- Recordings are base64 browser-local data. They are not demonstrated to be synchronized to Supabase `user_recordings`; the migration alone does not establish a connected recording workflow. Keep recordings out of automatic account sync.
- `src/app/dictionary/page.tsx` is a separate dictionary route with its own local storage helpers; it must be distinguished from `/curriculum` and `/user-dictionary` during navigation and storage consolidation.

### Unlock and reward integrity
- `src/app/world/page.tsx` reads the local `nurlingo_unlock_all` flag and its toggle can directly write three-crown values for the first ten `w1_lN` lessons into the local rewards object. This is a development convenience only, not a Premium entitlement mechanism or trusted completion record. It must be isolated from production entitlement checks before monetization.
- The visible progress on the current world page is derived from local `rewards.crowns`. Do not migrate these client-controlled totals as verified rewards without an event-level validation/reconciliation design.

### Language coverage and stable IDs
- `src/lib/i18n/index.ts` defines all six language directions: `hy-en`, `en-hy`, `hy-ru`, `ru-hy`, `en-ru`, `ru-en`.
- `src/lib/i18n/multilingual.ts` uses pair-aware lesson caching and pair-specific fallback lesson builders. Stable lesson IDs are reused across directions, so every sync key and completion record must include the language pair as well as lesson ID; current device completion upsert uses only `lesson_id`, which risks collisions if the same ID is completed in multiple language pairs.
- `src/lib/content/worlds.ts` defines 10 themed worlds and 90 stable lesson IDs in the everyday-learning catalogue. Preserve those IDs when restructuring navigation or access tiers.

### General dictionary route (`/dictionary`)
- The general trilingual dictionary is separate from the themed curriculum (`/curriculum`) and personal dictionary (`/user-dictionary`). It contains vocabulary, phrases, and dialogue entries backed by `data/dictionaries/unified-dictionary.json`.
- Its user-specific local state includes `nurlingo_dictionary_history`, `nurlingo_favorite_words`, and `nurlingo_view_preferences`. These three keys have now been added to the read-only legacy snapshot inventory and test coverage.
- `nurlingo_selected_voice` is already tracked in the inventory. `nurlingo_wav_manifest` is a generated audio manifest, not treated as personal progress data.

## Onboarding and learning configuration — latest source trace

A focused trace of `src/app/onboarding/page.tsx`, `src/app/learn/page.tsx`, and the language configuration helper confirmed additional user settings that must survive any backup or future account migration:

- `nur_language_preference`: selected interface/native language, written during onboarding and also consulted by lesson initialization.
- `nur_lang_config`: native language, learning language, direction pair, and onboarding completion timestamp/flag.
- `nurlingo_daily_goal`: onboarding's selected daily-minute goal. The rewards store also contains its own daily-goal state; these values must be reconciled deliberately rather than assumed identical.
- `nurlingo_onboarding_complete`: onboarding completion marker.
- `nur_learning_mode`: amateur/professional learning-mode preference.

These five keys have been added to `LEGACY_PROGRESS_KEYS`, so the existing read-only snapshot reader now captures them without changing their original browser keys. A focused reader test covers the language pair, daily goal, onboarding marker, and learning mode. The snapshot validator automatically accepts these stores through its registry-based allowlist.

### Completion persistence call-path detail

The current lesson-completion helper:
- returns immediately when `isSupabaseAvailable` is false;
- otherwise upserts `lesson_completions` with `device_id`, `lesson_id`, accuracy, HAYQ amount, crown level, and duration;
- uses conflict target `device_id,lesson_id`;
- catches and suppresses persistence errors.

The local reward/crown update happens before this best-effort cloud write. Therefore a successful local lesson remains successful even if the cloud write fails, but the UI currently receives no signal that cloud persistence failed. The completion row also still omits the language pair. Do not use this table as the canonical account-progress store until identity, pair-aware uniqueness, error reporting, and server-side reward validation are designed together.

### Personal dictionary manifest clarification

The current personal dictionary page reads/writes the main words and favorites stores and reads the selected voice. Its manifest and backup constants are not used by the inspected page paths. The admin dictionary route writes the manifest after local dictionary changes. The backup key's current writer/restore lifecycle remains unconfirmed; preserve it as opaque legacy data until its full caller chain is traced.

### Scope note

This is a targeted source trace, not yet an exhaustive repository-wide enumeration of every browser-storage key. No localStorage keys were renamed or deleted, and no authentication, cloud-sync, database, or Premium behavior was introduced.

### Legacy language-configuration compatibility keys

A deeper inspection of `src/lib/i18n/index.ts` found four older split/unified keys that remain part of the fallback read path:

- `nur_language_config` — older unified configuration object.
- `nur_source_lang` — legacy native/source language.
- `nur_target_lang` — legacy learning/target language.
- `nur_lang_pair` — legacy direction pair.

They have now also been added to the snapshot registry and covered by a compatibility-reader test. This is important because `loadLangConfig()` falls back from the current `nur_lang_config` object to these older values when the current object is missing or malformed. A backup must not preserve only the newest key while dropping the fallback state.

### Curriculum progress writer status

The current `src/app/curriculum/page.tsx` reads `nurlingo_lesson_progress` into page state but the inspected component does not write that key; it does write the view, favorites, and expanded-world preferences. Its actual progress writer or whether the key is legacy-only remains unconfirmed. Keep the key in the snapshot registry and do not infer that it is unused or safe to delete.

## Dictionary media and backup trace — follow-up

### Personal dictionary manifest and backup

The personal dictionary page declares `nurlingo_user_manifest` and `nurlingo_dictionary_backup`, but the inspected page's active read/write flow does not currently use either key. The admin dictionary route does write `nurlingo_user_manifest` after saving the local user-word list. Manifest entries point to static per-language audio paths under `/audio/{hy,en,ru}_user/`; they are not themselves audio recordings.

The backup key's writer and restore path remain unverified. It is retained in the legacy snapshot registry as parsed legacy data rather than treated as a proven, supported restore format. A future import/export feature must validate its schema and preview conflicts before replacing any current user dictionary data.

### User voice recordings

`src/lib/hooks/useAudioRecorder.ts` writes user-created recordings as data URLs in `userAudioRecordings` in browser localStorage. `src/lib/dictionary.ts` reads and writes that same key for playback and deletion. The earlier mismatch with a different recording key is already corrected in the current source.

These recordings can be large and are personal media. They are intentionally excluded from the general progress snapshot; they must not be silently copied into account sync or uploaded as part of a routine progress migration. If recording portability is later implemented, it should be a separate explicit export/restore operation with size checks and clear user consent.

### Curriculum page progress-key status

A targeted read of `src/app/curriculum/page.tsx` confirms it reads `nurlingo_lesson_progress` but does not write it in that page. The same page actively persists only its view preferences, favorites, and expanded-world selection. Repository-wide ownership of the lesson-progress key remains unresolved, so the key stays preserved and must not be removed based on this partial trace.

### New regression coverage

A reader test now verifies that the personal dictionary manifest and backup values are preserved in the snapshot while `userAudioRecordings` and `nur_device_id` remain excluded. This is test code added to the branch; it has not yet been executed.

