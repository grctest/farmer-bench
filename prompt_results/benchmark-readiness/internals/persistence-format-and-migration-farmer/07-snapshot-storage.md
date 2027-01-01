# Stage 7 — Snapshot storage

## Documented contract

`lat.md/persistence-formats.md#Snapshot storage module` says `persistLedgerAndEvents` appends only records newer than the per-run watermark, re-verifies the committed prefix and throws `ROW_HASH_MISMATCH` on a post-commit edit; `persistTasksAndMemory` writes the normalized read model; `pruneSnapshots` applies retention and deletes dependent task/memory/grid rows; `readWatermarks` collapses a missing meta row to zero; `verifyHashedRowPayload` is the single per-row digest rule; `verifySnapshotMatchesLedger` reconciles a frame against normalized rows.

## What works

- `src/farmbench/persistence/snapshot-storage.ts` exports `persistLedgerAndEvents`, `persistTasksAndMemory`, `pruneSnapshots`, `readWatermarks`/`readWatermarksOrNull`, `writeWatermarks`, `verifyHashedRowPayload`, `verifySnapshotMatchesLedger`, `parseSnapshotRow`, `readSnapshotImpl`, `readLatestSnapshotImpl`, `readSchemaVersion`.
- `writeSnapshotImpl` uses `ON CONFLICT (run_id, tick, state_hash) DO NOTHING`; `parseSnapshotRow` re-verifies hash + invariants wrapping failures in `PersistedDataError`; `persistLedgerAndEvents` re-verifies the committed prefix.
- Tests: `tests/unit/persistence/snapshot-watermark.test.ts` passed (4/4: truncate pruning, nightly cursor, watermark guard, replay frame paging); `integrity.test.ts`, `transcript-evidence.test.ts`, `phase-journal-replay.test.ts` passed (41/41 batch).

## Broken or missing

- **Medium — opening score differs from standalone NAV after retention.** In `tests/unit/persistence/run-store.test.ts` the `scores from the immutable opening after snapshot retention prunes it` test fails: `computeNav(readOpeningState)` matches, but `store.scoreRunAtStop('run-retained').opening.total` is `22178500` while `computeNav(opening).total` is `22137700` (a 40,800c gap). `scoreRunAtStop` → `scoreFarmRun(openingState, terminalState, outcome)` passes the opening state as the previous/opening baseline to `computeNav`, whereas the test compares against `computeNav(opening)` with no baseline. Either the opening baseline adjustment in `scoreFarmRun` is unintended or the test expectation is stale; needs triage because the opening mark is the scoring baseline.
- The row-hash mismatch path (`ROW_HASH_MISMATCH`/`STATE_HASH_MISMATCH`) is covered by `integrity.test.ts` (passed), not directly in this stage's probe.

## Fix

- Decide the intended contract for the opening mark (`scoreFarmRun` comment says “the opening mark is the start-of-run holding value and must not carry a terminal occupancy fee”). Align `scoreRunAtStop`/`computeNav` call arguments and the test expectation, and add an explicit assertion on the opening total.
