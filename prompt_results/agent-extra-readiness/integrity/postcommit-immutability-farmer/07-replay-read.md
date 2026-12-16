# Stage 7 — Replay read

Question: confirm a reload of committed state reproduces the original rows exactly.

## What works

- State snapshots reload through `parseSnapshotRow` (hash + invariants) and ledger/events through `readLedgerRows`/`readEventRows` (per-row digest), so a reload is byte-faithful or fails.
- `readLatestSnapshotImpl` returns the newest state, `listSnapshots` pages metadata, and replay commands reconstruct frames from committed rows without re-invoking the model or engine (`lat.md/cli-and-operations.md#Replay and reporting`).

## What is broken or missing

- Nothing; the read path is verified.

## Evidence

- Source-verified: `snapshot-storage.ts`; `replay-cursor.ts`.
