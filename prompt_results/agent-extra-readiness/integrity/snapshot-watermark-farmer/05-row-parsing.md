# Stage 5 — Row parsing

Question: trace `parseSnapshotRow`; does replay read exactly the rows in the committed range?

## What works

- `parseSnapshotRow` verifies the stored state hash and runs the hub before a snapshot is trusted (source-verified).
- Ledger/event rows are read with their per-row digests (`readLedgerRows`/`readEventRows`), ordered by `(tick, posting_id)` / `(start_tick, event_id)`, so replay reads the committed rows exactly, each verified.
- Replay commands (`replay`, `timeline`, `diff`) consume these rows without re-invoking the model or engine.

## What is broken or missing

- Nothing; the read range is the whole retained set (not watermark-bounded), and the watermark only controls writes. Duplicates are impossible by primary key.

## Evidence

- Source-verified: `snapshot-storage.ts` lines 238–300; `replay-cursor.ts`.
