# Stage 5 - Row parsing

Trace `parseSnapshotRow`; does replay read exactly the rows in the committed range?

## What works

- `parseSnapshotRow` (`snapshot-storage.ts:328-350`) decodes one snapshot row, recomputes its canonical state hash and rejects a mismatch, then runs the invariant hub. It returns exactly the state committed for that row - no merging across rows.
- Replay reads snapshots by ordered id (`readSnapshotImpl`, `ORDER BY id ASC|DESC LIMIT 1`, `:361-377`), never by an offset that could skip a row.
- Normalized ledger/event reads verify each row hash (`readLedgerRows`/`readEventRows`, `:265-284`) and are ordered by `(tick, posting_id)` / `(start_tick, event_id)`.
- `buildFullReplayTimeline` merges persisted day logs and events with the recorded transcript, sorted by tick, then sequence, then id, and never re-invokes the engine (`lat.md/runner-internals.md#Replay timelines and perturbation`).

## What is missing

- Replay uses day-log/transcript/snapshot row ids rather than the watermark itself; the watermark is only an append optimization. That is sound (the rows are the source of truth) but means a corrupted watermark could cause an unnecessary rescan, never a skipped row - a good failure direction.

## Verdict

Functional: replay reads committed rows exactly, and a damaged cursor fails safe by rescanning.
