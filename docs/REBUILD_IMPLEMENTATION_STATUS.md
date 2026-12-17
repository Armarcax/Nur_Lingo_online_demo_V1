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
