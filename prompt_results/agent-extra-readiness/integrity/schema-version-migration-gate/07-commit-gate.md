# Commit gate

## Scope

Trace committing a session phase; does a legacy or future store block the
commit?

## What works

- **Future store:** the commit is blocked before it can start — `openRunStore`
  throws in `assertSupportedSchemaVersion` (line 348) on the future version, so
  no `RunStore` handle exists to call `commitPhase` on. Probe A shows the
  rejection and that the file stayed untouched (`fileUnchanged: true`).
- **Legacy store:** the commit is blocked until migration — writable
  `openRunStore` runs `migrate` before returning the handle, so by the time
  `commitPhase` is callable the store is at v11. Probe B commits after a
  v4→v11 migration: `{dayLogId:1, snapshotId:2, transcriptId:null}` and the
  latest snapshot advances.
- `commitPhaseImpl` (`run-store.ts:1410+`) writes day log + snapshot + transcript
  in one transaction, and calls `writeSnapshotImpl` (`snapshot-storage.ts:62`),
  which persists ledger/event rows through
  `persistLedgerAndEvents` (watermark/hash gates) and then verifies the stored
  state hash on later reads.
- `writeSnapshotImpl` refuses to mutate an already-committed ledger posting or
  event payload (`ledger posting X changed after commit`,
  `event X changed after commit`).

## What is broken or missing

- No per-call schema assertion inside `commitPhaseImpl` (same design note as
  F-04): it trusts the handle opened through `openRunStore`. There is no
  reachable path in the codebase to obtain a writable handle at a legacy or
  future version, so the gate is effective.
- `tests/unit/persistence/run-store.test.ts` has one red migration fixture
  (F-02); see [03-legacy-store-probe.md](03-legacy-store-probe.md). It does not
  affect the commit gate.

## Evidence

- `runtime-probed` (Probe A/B): future v999 rejected at open; v4→v11 migration
  then a successful phase commit and `readLatestSnapshot` tick 1.
- `runtime-probed` (Probe C): a `--seed 1` dispatcher session through
  `invokeTool('end_phase')` committed `snapshots=5`, `dayLogs=4`,
  `ledgerRows=19`, `readLatestTick=4`.
- `source-verified`: `run-store.ts:336-352`, `run-store.ts:1410-1440`,
  `snapshot-storage.ts:62-120`.

