# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year show cursors advancing once, or can rollback or replay rescan drop records?

## Source-level evidence (runtime not re-probed)

- Cursor advancement is transactional with the rows it counts: `persistLedgerAndEvents` runs inside `commitPhase`'s transaction (`run-store.ts:1192-1202`), and the watermark update is the last step (`snapshot-storage.ts:222-229`).
- A rollback resets the cursor in the same transaction as the deletes (`run-store.ts:1103`), and a rescan is idempotent because of the primary keys and `ON CONFLICT DO NOTHING`.
- A stale or too-large cursor cannot drop rows: the rows are read by id, not by cursor, and the append path rescans from 0 when the arrays are shorter (`snapshot-storage.ts:155-160`).
- The failure direction is safe: a corrupted cursor causes re-insertion attempts, and a content mismatch throws rather than being skipped.

## What is missing for a fully evidenced claim

- No `--seed 1` rollback/replay run was executed (overnight rules). The probe design and expected result are in [07-replay-probe.md](07-replay-probe.md).
- The three Low findings (`W-01` observability, `W-02` prefix verification, `W-03` transcript retry idempotency) are robustness debts, not loss or duplication paths in normal operation.

## Verdict

Exactly-once cursor advancement and lossless replay are source-verified. Runtime not re-probed (environment restriction, not a source finding).
