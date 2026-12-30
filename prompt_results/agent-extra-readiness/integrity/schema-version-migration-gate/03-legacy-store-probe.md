# Legacy-store probe

## Scope

Open a pre-v5 store; do forward migrations run to the latest version before any
snapshot is read?

## What works

- On writable open, `src/farmbench/persistence/run-store.ts#openRunStore`
  runs `assertSupportedSchemaVersion(db)` and then `migrate(db)` (lines 344-351)
  before the `RunStore` facade is returned. `migrate` (line 899) iterates
  `MIGRATIONS` in index order, applies each missing version transactionally and
  sets `PRAGMA user_version = index + 1`.
- Per-version JS backfills run inside the same transaction: v3
  `backfillNormalizedRecords`, v5 `backfillStateHashes`, v8
  `backfillOpeningStates`, v10 `backfillRowHashes`. v5/v8/v10 backfills validate
  legacy state with `assertLegacyInvariants` before blessing it.
- No snapshot reader is reachable before `migrate` returns, because the only
  exported opener is `openRunStore` and `snapshot-storage` helpers are imported
  only by `run-store.ts`.

## Evidence

- `runtime-probed` (Probe A): a v4 store (replaying `MIGRATIONS` 1..4, with
  run_meta + snapshot + ledger rows) opened writable returns
  `readSchemaVersion=11`, `expectedSchemaVersion=11`, `runLoaded=true`,
  `ledgerRows=1` — migration completed before the snapshot read.
- `runtime-probed` (Probe B): after v4→v11 migration, a phase commit creates
  `{dayLogId:1, snapshotId:2}` and `readLatestSnapshot` returns tick 1.
- `source-verified`: `run-store.ts:336-352`, `run-store.ts:899-935`,
  `run-store.ts:1111-1130`.

## Caveats

- `tests/unit/persistence/run-store.test.ts` has a red v4 fixture (F-02). The
  fixture creates the ledger table but never inserts ledger rows, so v10's
  `backfillRowHashes` cross-check fails with
  `PersistedDataError: ledger row hashes do not match snapshot content` at
  `run-store.ts:1206`. A real v4 store has ledger rows; the shipped test fixture
  is incomplete. `tests/unit/persistence/migration-verification.test.ts` builds the same v4
  fixture correctly (it inserts ledger/event rows) and passes.

## Fix

- Repair the `run-store.test.ts` `[1, 2, 4]` fixture to insert `ledger`/`events`
  rows for `version >= 3` (mirror `createLegacyStore` in
  `migration-verification.test.ts`).

