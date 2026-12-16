# Stage 7 — Replay probe

Question: does a full replay produce each row exactly once, with no skips or duplicates?

## What works

- Ledger and event tables key on `(run_id, posting_id)` and `(run_id, event_id)`, so a rescan cannot duplicate rows; a re-committed identical row is a no-op.
- Posting ids are monotonic `POST-######` and survive rollback/replay (`lat.md/finance.md#Ledger`), and event ids are stable event keys.
- The replay timeline merges persisted day logs, events and transcript by tick/seq/id (`src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline`), each entry read once.

## What is broken or missing

- If a rolled-back branch mints a same-id row with different content, the commit throws instead of overwriting - a replay after divergent branching fails loudly (documented in the post-commit audit).

## Evidence

- Source-verified: `snapshot-storage.ts` schema keys; `ledger.ts#postLedgerEntry` id sequence; `replay-cursor.ts`.
