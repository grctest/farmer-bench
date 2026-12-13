# Stage 1 - Orientation

Do observation tools surface current watermark/cursor values before a commit?

## What works

- The agent sees the state that the cursor tracks: `get_observation` exposes the ledger summary, events and notices from committed state (`observe.ts:3336`), and the `RunStore` reader slice exposes verified normalized rows (`run-store.ts:579-582`).
- Session-level commit progress is tracked as `session.lastCommitted` (`dayLogId`, `snapshotId`, `transcriptId`, merged by `Math.max` in `session-commit.ts#mergeCommittedCheckpoint:62-75`) and is part of the session snapshot (`session-snapshot.ts:30,89`), so it survives a batch rollback.

## What is missing

- `W-01` (Low): the posting/event append watermarks are internal. `readWatermarks` has exactly one caller (`persistLedgerAndEvents`, `snapshot-storage.ts:151`) and is not part of the `RunStore` interface. Neither the agent nor an operator tool can inspect `posting_watermark`/`event_watermark` before a commit. That is acceptable for an internal append cursor but makes the exactly-once behavior unobservable except indirectly through row counts.

## Exact fix

Expose the watermarks on the reader slice (`RunStoreReader`) and in a run-inspection readout, so a replay/verification can compare cursor values with stored row counts.

## Verdict

Functional, with an observability gap.
