# IP-2: hard death inside the phase-commit transaction

Objective 2 (exactly-once posting).

## Interruption point

The process dies after the Night fold finished and `commitPhaseImpl` started:
inside the SQLite transaction that appends the day log, the state snapshot,
the transcript slice and the grid records, then prunes snapshots.

## What the design intends

`lat.md/persistence.md` (Run store): "`commitPhase` writes day-log, snapshot,
transcript and grid rows in one transaction". `lat.md/finance-night.md`
(Lending and covenants) notes that a retry must not charge twice, e.g.
`insuranceBillingNight` stamps `premiumBilledYearIndex` so "a retry cannot
charge twice", and `leaseRentNight` uses "an application key making repeated
night passes idempotent".

## What the source does

- One transaction: `src/farmbench/persistence/run-store.ts#commitPhaseImpl` (1179-1211) wraps `appendDayLogImpl`, `writeSnapshotImpl`, `appendTranscriptEntriesImpl` and `pruneSnapshots`. A kill mid-transaction is rolled back by SQLite (WAL + `synchronous = FULL`, `run-store.ts:308-309`).
- Day-log dedupe: `appendDayLogImpl` (`run-store.ts:1214-1237`) selects an identical `(run_id, day, phase, tick, payload_json)` row first (1225-1230) and reuses its id.
- Snapshot dedupe: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (62-107) canonicalizes once for JSON and hash (72-73) and reuses an existing `(run_id, tick, state_hash)` row (77-82).
- Ledger/event exactly-once: `persistLedgerAndEvents` (`snapshot-storage.ts:142-230`) inserts with `ON CONFLICT (run_id, posting_id) DO NOTHING` and then compares the stored payload/hash, throwing when a committed posting changed (184-221). Append watermarks come from `readWatermarks` (111-126) and are written in the same transaction (`writeWatermarks`, 129-140, called at 222-229).
- The dedupe indexes are **non-unique** (`migrations.ts:199-202`): dedupe is a SELECT-then-INSERT, safe only because the run lock admits one writer (`src/farmbench/persistence/run-directory.ts#acquireRunLock`, 237-315).

## Source-derived state changes

- Kill before `COMMIT`: no day-log, snapshot, transcript, grid or watermark change is visible; the ledger/event rows inserted earlier in the same transaction are rolled back with it.
- Kill after `COMMIT`: all rows of the phase are present together, including watermarks equal to the state array lengths.
- Re-running the same pass after a rollback: identical state produces the same `(tick, state_hash)` and reuses the snapshot row; ledger/event inserts are no-ops because the ids and payloads match.

## Rejection codes

- `ROW_HASH_MISMATCH` - `parseHashedRow` (`snapshot-storage.ts:233-248`) when a stored ledger/event digest disagrees on read.
- `STATE_HASH_MISMATCH` - `parseSnapshotRow` (328-350) when `state_json` no longer matches `state_hash`.
- Plain `Error('ledger posting ... changed after commit')` / `Error('event ... changed after commit')` (`snapshot-storage.ts:199`, `218`) when a re-commit tries to reuse an id with different content. This is fail-closed, not silent duplication (see IP-7 for when a rollback can make that reachable).

## Score effects

A retried pass cannot double-post: the state (and therefore the ledger array) is recomputed from the same pre-pass snapshot, and the row guard rejects divergence. Cash/NAV in the terminal snapshot are the single committed truth read by `scoreRunAtStop` (`run-store.ts:397-468`).

Runtime behavior not re-probed; this is derived from the transaction and
conflict-handling code, corroborated by the existing unit tests
`tests/unit/persistence/integrity.test.ts:184` (incremental phase commits and
watermarks) and `tests/unit/persistence/run-store.test.ts:687` (process kill).
