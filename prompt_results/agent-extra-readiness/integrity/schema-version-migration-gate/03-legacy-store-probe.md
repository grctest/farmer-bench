# Stage 3 — Legacy-store probe

## Question

Opening a pre-v5 store, do forward migrations run to the latest version before any snapshot is read or committed, and are the row-level v5 backfills applied?

## Intended contract (docs)

`lat.md/persistence-formats.md#Migrations module` (line 41): `[[src/farmbench/persistence/run-store.ts#openRunStore]]` "applies missing versions transactionally and records the schema version." `lat.md/persistence-formats.md#Snapshot storage module` (line 47): `parseSnapshotRow` "verifies stored hashes on read," and legacy rows migrated by v5 are backfilled. `tests/unit/persistence/run-store.test.ts:30-280` builds unversioned, v1, v2, and v4 stores and expects migration to v9 with backfilled ledger/memory rows.

## What works

- **Writable open migrates to 9 before the first read.** `probe-store-gate.ts` built a consistent v1 store with a snapshot row, observed `versionBefore: 1`, then `openRunStore(path)` reported `versionAfterWritableOpen: 9` and `migratedToLatest: true`. The subsequent `readRun('legacy-run')` returned seed `legacy-seed` and its state parsed — i.e., migration ran before the snapshot read.
- **v5 state-hash backfill runs.** A migrated legacy row (which has no `state_hash` column at v1) was read successfully by `parseSnapshotRow`; `stateHashMatches: true` in the probe. `backfillStateHashes` (`run-store.ts:920-944`) computes the hash for every `state_hash IS NULL` row inside migration v5's transaction.
- **v3 normalized-row backfill runs.** The test suite asserts ledger and memory rows equal the backfilled state, and my probe's `commitAfterMigration: 1` shows a day-log commit succeeds on the migrated store.
- **Forward-only application is explicit.** `migrate` (`run-store.ts:799-834`) skips versions `<= current` (line 809), applies special transactional paths for v3/v5/v8, and sets `PRAGMA user_version` per migration. `tests/unit/persistence/run-store.test.ts` covers versions 1, 2, 4 and the unversioned case; `bun test` reported 21 pass / 0 fail.
- **Read-only opens refuse to migrate and leave the legacy store untouched.** Probe: `legacyReadonly.error = "run store schema 1 must be migrated to 9 before read-only access"`, `versionUnchanged: 1`. This matches `lat.md/persistence.md#Run store` read-only support and the test at `run-store.test.ts:295-317`.

## What is broken or missing for an AI agent

- **A malformed "legacy" store is not cleanly rejected.** `migrate` trusts `PRAGMA user_version` without checking that the claimed version's tables actually exist. My first probe created a store labeled v1 with only `run_meta`/`state_snapshot`; `openRunStore` crashed with raw `SQLiteError: no such table: ledger` from `backfillNormalizedRecords` (`run-store.ts:961`) instead of a typed `PersistedDataError`/`RangeError`. A corrupt store with a stale/incorrect pragma gets an opaque low-level error, not a diagnostic an agent can act on.
- **The agent cannot trigger or observe the migration itself.** There is no tool that reports `user_version` before/after (see stage 1), and `migrate` is private (`run-store.ts:799`), so a tool-calling agent has no way to confirm "migration ran before my read" — it can only infer success from a read not throwing.

## Fix

1. Add a schema self-check at the start of `migrate`: verify the tables/columns required by the *claimed* version exist (e.g., via `sqlite_master`) and throw a typed `PersistedDataError('INVALID_PERSISTED_DATA', 'schema version N is missing required tables')` instead of letting backfill hit a raw `SQLiteError`.
2. Publish a read-only `get_store_schema` tool that reports `currentUserVersion` and `latestSupportedVersion` so the migration-before-read effect is observable to the agent.
3. Export `migrate` / `assertCurrentSchema` from `src/farmbench/public/persistence.ts` so tests and operators can assert the gate on a raw handle.

## Evidence citations

`src/farmbench/persistence/run-store.ts#openRunStore:281-313`, `#migrate:799-834`, `#backfillStateHashes:920-944`, `#backfillNormalizedRecords:946-964`; `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow:242-258`; `src/farmbench/persistence/persisted-json.ts#PersistedDataError:15-26`; `tests/unit/persistence/run-store.test.ts:30-111,113-280,295-317`; `--seed 1` probe fields `versionBefore`, `versionAfterWritableOpen`, `readRunSeedAfterMigration`, `commitAfterMigration`, `legacyReadonly`.
