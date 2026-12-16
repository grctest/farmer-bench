# Replay and exactly-once

## What the design promises

- `lat.md/finance-night.md`: Night is an ordered sequence of independently testable subsystems; order is hash order.
- `lat.md/persistence.md#Canonical state and persistence`: snapshot writes dedupe `(run_id, tick, state_hash)`; ledger/event rows are content-addressed and re-committed runs converge.

## What the code does (source-verified)

- The Night tick runs entirely in memory through `src/farmbench/engine/tick.ts#runTick`; the run store sees the result only when `commitPhase` runs. A kill mid-Night therefore discards every uncommitted pass, and a resume from the last committed snapshot re-executes them deterministically from the same seed/state - no duplicated ledger entry, because nothing was posted yet.
- Once a phase is committed, `persistLedgerAndEvents` appends only rows newer than the `run_meta` watermarks and uses content-addressed inserts with `DO NOTHING` on conflict plus a payload-equality guard, so a retried commit that re-sends the same rows converges instead of duplicating.
- `writeSnapshotImpl` returns the existing snapshot id for the same `(run_id, tick, state_hash)`.
- `pruneSnapshots` keeps the newest `retention` snapshots and deletes dependent task/memory/grid rows with them.

## Gap: transcript rows have no dedupe key

`appendTranscriptEntriesImpl` (run-store.ts 1114-1135) is a plain `INSERT` per entry, unlike day-log and snapshot. The session tracks `persistedTranscriptLength` in memory and only advances it after a successful commit; a crash after the SQLite commit but before that in-memory update (or any re-commit of the same slice after a reopened store) would append the same transcript entries again, duplicating derived timeline ids. Ledger and events are protected by watermarks/content addressing; transcript is not.

## Verdict

PASS for exactly-once ledger/event posting; the transcript append is the weakest link (F2).
