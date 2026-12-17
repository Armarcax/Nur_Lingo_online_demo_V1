# NUR Lingo — Local-first progress compatibility design

**Status:** design proposal with limited, additive reliability hardening implemented; full progress migration/sync remains unimplemented.
**Branch:** `rebuild/nurlingo-safe-restructure`
**Baseline safety:** preserve every existing localStorage key and current local-first learning path until the migration has been tested against real browser data.

## 1. Goals and non-goals

### Goals
- Keep guest learning usable offline and without registration.
- Preserve existing progress, crowns, rewards, grammar markers, mastery, curriculum state, personal dictionary, and user recordings.
- Add an explicit, inspectable export/import boundary for later account linking.
- Make account sync idempotent and conflict-aware.
- Keep reward granting and subscription entitlement authoritative on the server.
- Make cloud unavailability visible; never report a mock/no-op write as saved.

### Non-goals for this phase
- No database writes or migrations.
- No renaming/removing localStorage keys.
- No account, billing, Premium, or HAYQ-token launch.
- No automatic upload of personal recordings or dictionary data.
- No merge into `main` and no production deployment.

## 2. Compatibility principle

The existing keys are legacy storage contracts. The first implementation should be an additive adapter that reads the old keys and produces a versioned snapshot. It must not move, rewrite, or delete source values.

Suggested module boundary:
- `src/lib/progress/legacy-keys.ts`: constants for verified legacy keys only.
- `src/lib/progress/snapshot.ts`: typed snapshot envelope and schema version.
- `src/lib/progress/legacy-reader.ts`: guarded, read-only extraction from localStorage.
- `src/lib/progress/validation.ts`: runtime validation and size/shape checks.
- `src/lib/progress/merge.ts`: pure deterministic merge functions, initially unit-tested only.
- `src/lib/progress/index.ts`: stable exports.

No existing page should be migrated to these helpers until the reader is validated against representative browser profiles.

## 3. Snapshot envelope

Proposed envelope (illustrative; actual interfaces must be validated against the current TypeScript types):

```ts
interface ProgressSnapshotV1 {
  schemaVersion: 1;
  exportedAt: string;
  source: "guest-local" | "account";
  languagePair?: { native: "hy" | "en" | "ru"; learning: "hy" | "en" | "ru" };
  stores: {
    rewards?: unknown;
    lessonSession?: unknown;
    lessonMistakes?: unknown;
    lessonAttempts?: unknown;
    grammarStudied?: unknown;
    adaptiveMastery?: unknown;
    curriculumProgress?: unknown;
    curriculumPreferences?: unknown;
    personalDictionary?: unknown;
    personalDictionaryFavorites?: unknown;
    userRecordings?: unknown;
  };
}
```

The initial reader should preserve each store's raw JSON-compatible shape. Normalization belongs in later, individually tested migrations, not in the first export.

## 4. Known legacy storage contracts

The source audit has confirmed the following key families. The reader must check existence and parseability without mutating the source.

### Lesson session
- `nur_lesson_session_v1`
- `nur_lesson_mistakes_v1`
- `nur_lesson_attempts_v1`

The active session's 24-hour expiration must not be applied to durable progress or completion history.

### Rewards and quests
- `nur_lingo_seeds_v4`
- `nur_daily_xp`
- `nur_daily_xp_date`
- `nur_daily_quests`

The reward object includes currency-like counters, crowns, hearts, streak state, goals, XP/level, and achievements. These values are client-controlled and are not authoritative account balances.

### Grammar and adaptive mastery
- `nur-grammar-studied-v1`
- `nur_mastery` (malformed legacy content is now preserved once under `nur_mastery_corrupt_backup_v1` before a later valid save can replace it)

A studied-unit marker is not equivalent to mastery. Preserve stable word/unit IDs.

### Curriculum
- `nurlingo_lesson_progress`
- `nurlingo_curriculum_view`
- `nurlingo_curriculum_favorites`
- `nurlingo_curriculum_expanded`

The page reads lesson progress; its writer was not confirmed in the inspected code. Trace all writers before treating this store as canonical.

### Personal dictionary
- `nurlingo_user_dictionary`
- `nurlingo_user_manifest`
- `nurlingo_dictionary_backup`
- `nurlingo_user_favorites`
- `nurlingo_selected_voice`

Keep bundled dictionary fallback behavior. Do not upload user-authored dictionary content without a clear consent/data policy.

### Audio recordings and device completion
- `userAudioRecordings`
- `nur_device_id`

Recordings may be large base64 payloads. Exclude them from the default account snapshot; provide a separate explicit export/backup path later. A browser-generated device ID is not authentication.

## 5. Merge rules — proposed, not yet implemented

| Data | Proposed merge |
|---|---|
| Completed lesson IDs / crowns | Per lesson, keep highest verified crown; server must validate account rewards separately |
| Session in progress | Keep on originating device; do not overwrite a newer active session with a stale device snapshot |
| Mistakes / attempts | Union by stable exercise ID and event identity; deduplicate; cap retained history |
| Grammar studied IDs | Set union, after validating IDs against current catalogue |
| Adaptive mastery | Per word, compare event timestamps and score; never downgrade due to stale snapshot |
| Daily XP / quests | Recompute from validated activity events; do not add raw totals from two devices |
| Streak | Recompute from dated activity; never sum streak counters |
| Personal dictionary | Merge by stable entry ID; detect same-ID conflicting edits and preserve both for review |
| Favorites / UI preferences | Last-write-wins using explicit updatedAt; if absent, preserve both or prefer local without destructive overwrite |
| Audio recordings | Excluded from automatic sync; explicit opt-in later |

A snapshot alone cannot prove that a completion or reward is legitimate. Server-side reward events must be idempotent and tied to authenticated user + stable lesson/event ID.

## 6. Database direction — requires schema verification first

The current `lesson_completions` device table is not a safe account identity boundary: its checked-in RLS policies permit broad anonymous/authenticated reads and writes. Do not extend it as the account progress table.

Before account sync is implemented:
1. Verify the live Supabase project, deployed migration history, table definitions, indexes, and RLS policies.
2. Create a reviewed base schema migration; current checked-in migration history starts with alterations that assume tables already exist.
3. Use `auth.uid()`-scoped policies for account-owned rows.
4. Separate immutable lesson/reward events from derived progress summaries.
5. Make reward claims idempotent with a unique event key and server-side calculation.
6. Add entitlement records with server-side expiry/status checks.
7. Keep guest/device progress local unless the user explicitly links/imports it.

Never use a browser localStorage device ID as an authorization secret.

## 7. Failure behavior

- Missing Supabase config: local learning continues; cloud state is clearly “not connected”.
- Supabase timeout/error: retain local state and queue a retry only after a durable outbox design exists.
- Invalid legacy JSON: report the affected key in diagnostics; do not overwrite or delete it.
- Storage quota: preserve existing data, surface export/space guidance, avoid silently truncating.
- Account sign-out: retain local guest data; do not erase it.
- Premium expiry: retain all progress; only gate future access to premium-only material.

## 8. Test plan before integration

1. Seed browser storage with each legacy key and verify snapshot extraction byte-for-byte / value-for-value.
2. Test missing, malformed, null, and unexpectedly large values.
3. Test browser storage unavailable/private-mode exceptions.
4. Verify snapshot export does not modify localStorage.
5. Test deterministic merge with duplicate events and stale snapshots.
6. Verify rewards are not doubled when the same snapshot is imported twice.
7. Verify guest learning works with Supabase env vars absent.
8. Verify cloud errors never show “saved”.
9. Verify old pages still read the original keys unchanged.
10. Test with a copy of real user browser data before enabling migration.

## 9. Open questions before coding account sync

- Confirm which Supabase project is production and whether it is the intended auth provider.
- Obtain the actual deployed schema/migration history (not just checked-in SQL).
- Decide whether personal dictionary entries sync by default or only after consent.
- Decide whether user recordings remain device-only or receive a separate opt-in cloud backup.
- Define the source of truth for curriculum lesson completion after tracing all readers/writers.
- Define reward semantics: whether HAYQ is purely in-app points or has any external/token value. Do not imply redeemability unless explicitly implemented and verified.

## 10. Current audit boundary

This document is a proposed compatibility design derived from source inspection. It is not an implemented migration or a claim that account sync, Supabase persistence, billing, or Premium currently works. No existing runtime code, storage key, database policy, or production setting was changed.

## 11. Implemented reliability guardrails (branch only)

The following small runtime safeguards have since been added on `rebuild/nurlingo-safe-restructure`:

- The mastery reader validates each stored entry, tolerates malformed JSON, keeps valid entries from mixed stores, and preserves the original raw payload once under `nur_mastery_corrupt_backup_v1`. It does not automatically rewrite or delete the legacy `nur_mastery` key during reading.
- Mastery score inputs are finite-checked and constrained to the 0–1 range.
- The lesson completion cloud-write path now checks `isSupabaseAvailable` before using the browser client. The no-credentials mock is no longer treated as a persistence destination.
- Focused Vitest coverage was added for mastery compatibility and recovery.

These are guardrails, not a full migration. No account sync, durable cloud outbox, server-authoritative reward processing, entitlement system, database migration, or production configuration change has been implemented. Tests and build have not yet been run in this session.
