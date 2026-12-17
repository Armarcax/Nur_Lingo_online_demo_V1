# NUR Lingo — Rebuild Implementation Status

**Working branch:** `rebuild/nurlingo-safe-restructure`  
**Production/main:** untouched  
**Last implementation checkpoint:** learning-world navigation foundation

## Implemented in this branch

### 1. New two-world learning hub
Added `src/app/worlds/page.tsx`.

The new page presents the agreed top-level structure:

- **Լեզուներ:** Այբուբեն, Քերականություն, Ընթերցանություն, Առօրյա հաղորդակցություն, Հիմնական բառարան, Իմ բառարանը.
- **Գործնական գիտելիքներ:** Վարորդական իրավունք and Քաղաքացիական պաշտպանություն.
- **Կախարդական խոհանոց:** visible as a clearly marked upcoming section; no incomplete or unsafe cooking lessons are presented as available.

The page displays the configured native → learning language pair and has Armenian, English, and Russian interface copy.

### 2. Entry points updated
- The language module on the home page now opens `/worlds`.
- The navigation drawer now links to `/worlds` as the learning-world overview.
- The existing `/world` route remains available and is explicitly labelled as everyday communication.

### 3. Audio utility removed from ordinary navigation only
The `/vocab-audio` link was removed from the standard navigation drawer. The route and its implementation remain in the repository and were not deleted.

## Verification performed

- Re-fetched the updated files from the working branch.
- Confirmed the home page points to `/worlds`.
- Confirmed the navigation drawer contains `/worlds` and preserves `/world`.
- Confirmed the drawer no longer contains a `/vocab-audio` link.
- Confirmed the new hub links to the existing learning routes.
- No production build or TypeScript test has been run in a local project environment. Do not treat source inspection as a successful build.

## Important blockers discovered before account and subscription work

### Authentication is not yet implemented as a complete app flow
The route inventory contains no dedicated sign-in, sign-up, or account pages. The onboarding page selects a native language, learning language, and daily goal, then saves them in localStorage. This is not account registration.

### Database migrations are incomplete as a standalone schema history
The checked-in migration directory begins with `002_add_currency.sql`, then includes migrations numbered 003–006. The base schema migration is not present in the checked-in migration directory. Existing hosted database state must not be inferred from these files alone.

### Access-control policies need a security review
The checked-in migrations for `lesson_completions` and `dictionary_entries` contain permissive anonymous/authenticated write policies. These policies should be reviewed and replaced with ownership-aware policies before account-linked progress or paid access is introduced. No database policy was changed in this UI/navigation milestone.

### Subscription enforcement is not present in the route inventory
No dedicated subscription, billing, premium, or pricing route/file was found in the inspected repository tree. The agreed Demo / Free / Premium model is therefore not represented as a verified working entitlement system yet.

## Next implementation sequence

1. Finish tracing all progress and rewards writes; preserve existing localStorage/device data.
2. Design the canonical user identity, language preferences, and progress model around the existing stable lesson IDs.
3. Add authentication only after the actual Supabase schema and environment requirements are known.
4. Add server-verified Demo / Free / Premium entitlements; do not rely on client-only locks for paid access.
5. Migrate route navigation and section access incrementally, preserving existing route compatibility.
6. Add the Magic Kitchen content model and age-appropriate learning activities after the core structure is stable.
7. Run the full local checks and compare content/audio inventories before handing off a ZIP.

## Safety and preservation guarantees for this branch

- Do not merge this branch into `main` without explicit approval.
- Do not deploy it to the live site.
- Do not delete existing content, audio assets, learning routes, or progress keys during the rebuild.
- Do not claim authentication, subscription enforcement, cloud sync, or test/build success until verified.


## Latest audit checkpoint — progress and rewards

**Audit documentation commit:** `7365e03545575587848cadc92a9c717f18e28d1d`

The data inventory now also records:
- the `nur_lingo_seeds_v4` reward store and its daily XP/quest companion keys;
- world completion being derived from crown levels;
- the local lesson-completion flow and its best-effort Supabase write;
- the development `nurlingo_unlock_all` flag writing crown values;
- why local rewards and client-submitted completion values cannot serve as trusted account/premium authority.

**Important:** this is still an audit/documentation milestone. No progress/reward runtime code has been refactored yet. No tests/build were run. The next source task is to trace the actual `saveCompletionToSupabase` implementation and all imports/callers, then map the existing migration policies against those writes before designing a backward-compatible persistence adapter.


## Latest checkpoint — expanded data inventory

**Audit commit:** `f321b230c14902f7538e26e5de2bf81a7bb453fb`

The data inventory now includes the additional grammar, adaptive mastery, curriculum, and personal-dictionary localStorage stores. It also distinguishes:
- local grammar study markers from adaptive mastery;
- curriculum view/favorites preferences from curriculum completion data;
- the personal dictionary's local data/fallback behavior from the database dictionary table;
- user audio recordings stored by the browser hook from the separate authenticated `user_recordings` table migration.

### Database migration review — additional findings

- Migration `002_add_currency.sql` alters `users`, `user_lesson_progress`, `lessons`, and `exercise_attempts`, but the checked-in migration sequence still has no base creation migration for those tables.
- Migration `003_add_leaderboard.sql` creates `leaderboard_weekly` with an auth-user foreign key and public SELECT policy; write policy is limited to the matching authenticated user.
- Migration `004_user_recordings.sql` creates an authenticated, owner-scoped `user_recordings` table.
- The user-recording UI component inspected here calls the browser recording hook; this inspection did not establish that the component writes to the Supabase `user_recordings` table.
- The app's `/api/credits` route is a proxy to the external WAV provider's account credit endpoint, not learner HAYQ or subscription balance.

### Persistence call path confirmed

The inspected lesson page creates/reuses `nur_device_id` in localStorage and upserts one `lesson_completions` row per `device_id + lesson_id`. The current migration's RLS policies allow anonymous/authenticated table-wide reads and unrestricted inserts/updates, so the comment claiming device ownership is not enforced by those policies. A device ID stored in browser localStorage is also not a strong identity or authorization credential.

### Scope boundary

The repository audit is still source-level. We do not have verified access to the live Supabase schema, deployed migration history, production RLS configuration, or runtime environment. No database migration or application persistence behavior was changed. The next safe implementation step remains a compatibility design and test plan, not an immediate replacement of localStorage or the current device-completion path.


## Local-first progress adapter — first additive implementation

**Design commit:** `7803390496d4580c76e5de795c0d212d390edf19`
**Adapter implementation commits:** `54b9602e` through `5fcf6082`

Added a new isolated module under `src/lib/progress/`:
- `legacy-keys.ts`: central registry of verified legacy progress keys, plus explicit exclusions.
- `snapshot.ts`: versioned `ProgressSnapshotV1` envelope and diagnostic types.
- `legacy-reader.ts`: read-only extraction from browser storage. Valid JSON is parsed; bare strings are retained verbatim; missing/read-error keys are reported.
- `index.ts`: stable exports.
- `legacy-reader.test.ts`: Vitest cases for reading without mutation, missing keys, read errors, and injected storage.

Safety properties:
- This adapter does not write, rename, or delete any legacy key.
- Existing learning pages have not been switched over to the adapter.
- `userAudioRecordings` is deliberately excluded from automatic snapshots because it may contain large base64 recordings; `nur_device_id` is excluded because it is not an account credential.
- Browser storage access is guarded for privacy modes where accessing `window.localStorage` itself can throw.

**Verification boundary:** test cases have been added but have not yet been executed. The only check visible on the current GitHub head is Vercel's “No unresolved feedback” check; it is not a TypeScript, unit-test, or production-build result. No claim of successful build/tests is made.

Next: review the adapter source and tests, then run local `npm run type-check` and `npm test -- src/lib/progress/legacy-reader.test.ts` on the downloaded branch before integrating any existing page or enabling sync.

## Backup import validation — additive checkpoint

**Implementation commits:** `7b8cf699`, `4dec0f3a`, `54792b54`

Added `src/lib/progress/snapshot-validator.ts` and focused Vitest coverage.

- Validates the version-1 snapshot envelope before any future restore operation.
- Rejects unsupported schema versions and unknown store names instead of silently importing only part of a backup.
- Rejects malformed diagnostics, non-finite numbers, functions, and values nested beyond the supported depth.
- Does not access or mutate browser storage.
- Exported through the progress module's public index.

**Important boundary:** this is validation only. There is still no restore, merge, cloud-sync, account-authentication, or reward-reconciliation path. No existing learning page has been connected to the new progress module.

**Verification:** tests were added but have not been executed in a local checkout. The validator is source-reviewed only; TypeScript and build status remain unverified.

### Newly confirmed compatibility risk

The lesson page calls `saveCompletionToSupabase(...)` after locally awarding rewards and saving the crown. The Supabase client currently falls back to a mock whose write methods return success-shaped placeholders when environment variables are absent. This can make a non-persistent write look successful. Before integrating account sync, the client must expose an explicit unavailable state and callers must distinguish a real persisted write from the mock fallback. Do not change this behavior in isolation until all call sites and their user-facing error handling have been traced.

## Everyday communication includes dialogues

**Implementation commit:** `447700ec`

Updated `src/app/worlds/page.tsx` to make the relationship explicit in the learning-world hub:

- The everyday communication section now contains two connected entry points: themed everyday lessons (`/world`) and dialogues (`/dialogues`).
- The dialogue description explicitly frames the conversations as aligned with everyday topics, vocabulary, and practical examples.
- Both entry points are grouped under one everyday communication heading in Armenian, English, and Russian.
- Dialogues are no longer presented as a separate top-level language-learning category in the hub.

The existing `/dialogues` route and its content remain intact. The bottom navigation's direct dialogue shortcut is retained for quick access; it is a shortcut, not a separate learning world. No dialogue content or route behavior was changed.

## Navigation grouping update — core vocabulary

- Moved the existing `/curriculum` entry (Հիմնական բառարան) from the general Languages card grid into the **Everyday communication** section.
- Everyday communication now contains three connected parts: themed everyday lessons (`/world`), dialogues (`/dialogues`), and core thematic vocabulary (`/curriculum`).
- Updated the Armenian, English, and Russian section descriptions to make the lessons, dialogues, and vocabulary feel like one coherent learning path.
- The route and existing curriculum content were preserved; this is a navigation/grouping change only.
- No tests or production deployment were run as part of this change.

- Follow-up navigation update: moved `/user-dictionary` (Իմ բառարանը) into **Everyday communication** as well. The section now groups themed lessons, dialogues, the core thematic vocabulary (`/curriculum`), and the learner's personal dictionary (`/user-dictionary`). Updated HY/EN/RU descriptions. Existing routes, saved words, and dictionary storage were not changed.

## Local progress reliability hardening

- Hardened `src/lib/adaptive/mastery.ts`: malformed JSON no longer crashes learning pages; valid legacy mastery entries are retained; invalid entries are filtered from the in-memory result; the original raw value is preserved once under `nur_mastery_corrupt_backup_v1` before recovery can be overwritten by a later save.
- Mastery scores are now checked for finite values and constrained to the supported 0–1 range. Browser storage failures do not crash the learning flow.
- Added `src/lib/adaptive/mastery.test.ts` for legacy reads, corrupt JSON recovery, mixed valid/invalid entries, score validation, and due-word filtering.
- Hardened lesson completion persistence in `src/app/learn/page.tsx`: it now checks `isSupabaseAvailable` before calling the fallback-capable client. When Supabase credentials are absent, the app no longer makes a non-persistent mock write that looks successful.
- These changes do not rename or remove existing progress keys and do not change the local rewards/crown calculation.
- Test files were added but have not been executed in this remote GitHub-only work session. Type-check/build status remains unverified.

## Development unlock bypass isolation

- The `/world` page previously rendered a lock/unlock-all control in every build. Enabling it wrote `nurlingo_unlock_all=true` and locally granted three-crown progress to the first ten `w1_lN` lessons.
- The control, persisted flag read, and unlock override are now restricted to `NODE_ENV === "development"`. Production builds do not render the bypass control and do not apply the override.
- Existing crown values already stored in a browser are intentionally not deleted or rewritten; doing so could erase legitimate user progress. This means previously granted local crowns cannot be distinguished from earned crowns without a separate reconciliation process.
- This is a client-side development safeguard, not the final Premium access-control system. Production Premium entitlements still require server-side authorization.

- Final dictionary grouping clarification: the standalone trilingual reference route `/dictionary` is also included in **Everyday communication**. It remains distinct from `/curriculum` (structured thematic/core vocabulary) and `/user-dictionary` (the learner's personal saved vocabulary). The section now exposes all three dictionary experiences alongside everyday lessons and dialogues; the underlying routes and data stores remain unchanged.

## Latest checkpoint — onboarding preferences added to backup inventory

**Implementation commits:** `07765aba`, `6faffb7b`, `84a5b2b2`

The read-only legacy snapshot registry now also includes:
- `nur_language_preference`
- `nur_lang_config` (native language, learning language, pair, onboarding metadata)
- `nurlingo_daily_goal`
- `nurlingo_onboarding_complete`
- `nur_learning_mode`

Added a focused unit test for capturing these preferences. The existing snapshot validator derives its allowed store names from the registry, so these additions are accepted without changing the snapshot schema version.

### Newly confirmed persistence details

- Lesson completion is still written only as a best-effort device-level upsert, keyed by `device_id + lesson_id`; errors are swallowed and the language pair is not included.
- Local rewards and crown state are updated before the cloud upsert. The local lesson flow therefore does not depend on the cloud write, but cloud failure is currently invisible to the learner.
- The personal dictionary page uses its words/favorites/voice keys; the admin dictionary route writes the personal manifest. The backup key's complete writer/restore lifecycle remains unconfirmed.

### Verification boundary

This was a remote source-edit session through GitHub. The new test has been added but not executed; TypeScript and production build remain unverified. No production branch, deployment, database schema, or existing user storage was changed.

### Next source work

1. Continue targeted storage-key and Supabase caller tracing across the remaining routes/components.
2. Verify dictionary backup/manifest lifecycle and curriculum progress writers.
3. Design pair-aware, authenticated progress synchronization without treating device IDs or local crowns as trusted identity/rewards.
4. Add automated tests and run the full checks in a local checkout before any runtime migration.

## Follow-up — legacy language configuration coverage

**Implementation commits:** `0beb3cf5`, `93c1b6f6`, `9cde0167`

The snapshot registry and reader tests now preserve the older language-configuration fallback keys used by `loadLangConfig()`:
- `nur_language_config`
- `nur_source_lang`
- `nur_target_lang`
- `nur_lang_pair`

This prevents a future backup from preserving the current language config while omitting older fallback settings still read by the app.

The curriculum route's `nurlingo_lesson_progress` key is currently read into state, but no writer was found in that page. The actual writer or legacy-only status remains open; the key stays in the snapshot registry.

**Branch comparison:** the rebuild branch is 49 commits ahead of `main`, 0 behind. The main branch remains untouched. No push-triggered GitHub Actions run was returned for the latest documentation checkpoint, and the added Vitest cases have not been executed. Local type-check/build remain required before any handoff as a tested build.

## Dictionary storage follow-up

**Implementation commits:** `82237529`, `ab442f75`

Further source tracing confirmed:
- The personal dictionary manifest stores paths to static language audio assets; it is not the recordings payload.
- The declared personal dictionary backup key has no confirmed active writer/restore flow in the inspected page. It is preserved as legacy snapshot data, but is not yet a validated import format.
- User recordings are stored as base64 data URLs in `userAudioRecordings`, shared by the recorder hook and dictionary playback helpers. These large personal media blobs remain deliberately excluded from routine progress snapshots and any future automatic account sync.
- The curriculum page reads `nurlingo_lesson_progress` but its inspected component does not write it; the actual owner remains unresolved.

Added a regression test that checks manifest/backup preservation and confirms recordings/device ID are not included in the progress snapshot. The test is not yet executed.

**Next:** complete the remaining writer/reader ownership map, then implement a user-controlled export/restore flow with validation and a preview/rollback strategy. No live user storage is touched by these source changes.

