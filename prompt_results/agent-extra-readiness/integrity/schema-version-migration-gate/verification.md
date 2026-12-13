# Verification - schema-version migration gate (re-run)

Source-only re-run. No dispatcher probe, season, or live provider was run; runtime not
re-probed. Evidence classes: source-verified (file:line) and committed-artifact (tests).

## Verified

| Claim | Evidence |
|---|---|
| Version is the authoritative `PRAGMA user_version` | `src/farmbench/persistence/snapshot-storage.ts:22-27` |
| Writable open migrates before returning a handle | `src/farmbench/persistence/run-store.ts:303-311`, `821-856` |
| Read-only open asserts the exact current version | `run-store.ts:305-307`, `859-872` |
| Future versions rejected on both paths | `run-store.ts:823-828`, `862-866`; test `tests/unit/persistence/run-store.test.ts:282-293` |
| Read-only never migrates | `run-store.ts:305-307`; test `run-store.test.ts:295-317` |
| Migrations are transactional and version-stamped together | `run-store.ts:829-850` |
| `latestVersion` comes from the last array element's field | `run-store.ts:823`, `861` |
| v5/v8 backfills do not validate state invariants | `run-store.ts:937-969`, `972-995` |
| v10 adds `row_hash` without backfill; NULL means unverified | `src/farmbench/persistence/migrations.ts:195-205`; `snapshot-storage.ts:234-255` |
| Watermark (`>= 5`) and row-hash (`>= 10`) gates are schema-driven | `snapshot-storage.ts:147-183` |
| Snapshot read re-hashes and checks invariants | `snapshot-storage.ts:321-350` |
| Migration tests cover only versions 1, 2, 4 and two edge cases | `run-store.test.ts:113`, `282-317` |
| State `schemaVersion` gate requires 1 | `src/farmbench/engine/state/invariants.ts:122`, `215` |

## Not verified

- No store was opened at a legacy or future version in this re-run; all conclusions are from
  source and the committed tests. Fixed setup if run later: build stores at `user_version`
  1..9 and 999 from the test fixtures, attempt a snapshot read and a phase commit at each.

## Queries used

- `grep -n "readSchemaVersion|assertCurrentSchema|latestVersion|function migrate" src/farmbench/persistence/run-store.ts`
- `grep -n "readSchemaVersion" src/farmbench/persistence/snapshot-storage.ts`
- `grep -n "export const MIGRATIONS|version:" src/farmbench/persistence/migrations.ts`
- `grep -n "schemaVersion" src/farmbench/engine/state/invariants.ts`
- `grep -n "for (const version|future|readonly" tests/unit/persistence/run-store.test.ts`
- reads of `run-store.ts` (open/migrate/assert/backfills), `migrations.ts`, `snapshot-storage.ts`.
