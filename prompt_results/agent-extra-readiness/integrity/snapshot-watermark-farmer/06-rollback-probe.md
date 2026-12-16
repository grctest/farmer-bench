# Stage 6 — Rollback probe

Question: force a rollback and rescan; are already-committed rows skipped correctly without loss?

## What works

- `src/farmbench/persistence/run-store.ts#truncateRunAfterImpl` deletes day logs, snapshots, tasks, memory, grid rows and transcript entries past the checkpoint, and resets both watermarks to 0 in the same `try/finally` (source-verified, lines 1173–1220). The comment states the rollback state may be shorter than the persisted arrays, so the next commit rescans.
- The rescan is safe because ledger/event inserts are `ON CONFLICT DO NOTHING` and the equality guard rejects only a genuine content change (post-commit audit).

## What is broken or missing

- Resetting to 0 forces a full rescan of the whole ledger/event arrays on the next commit, O(n) per rollback (F2). Correctness is preserved; cost is not.

## Evidence

- Source-verified: `run-store.ts` lines 1173–1220; `snapshot-storage.ts` lines 155–225.
