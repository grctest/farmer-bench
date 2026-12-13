# Stage 7 - Replay probe

Does a full replay produce each row exactly once, with no skips or duplicates?

## Probe design (static; runtime not re-probed)

A `--seed 1` season replay would: play phases to a checkpoint, capture `checkpointRun()`, play more phases, call `truncateRunAfter(checkpoint)`, replay the same transcript, and compare the ledger/event row sets before and after.

Expected from source:

1. After truncation, the watermark is 0 (`run-store.ts:1103`) and ledger/event rows are still present.
2. Replay re-inserts every row; `ON CONFLICT DO NOTHING` plus the payload-equality guard keeps exactly the original row set (`snapshot-storage.ts:164-220`).
3. `readLedgerRows`/`readEventRows` return each row once, verified (`:265-284`).
4. If the replay diverges (different content at the same id), the commit throws rather than duplicating (`:190-201`; `W-03` context in the sibling post-commit audit).

## What works

The ordering and uniqueness guarantees come from primary keys `(run_id, posting_id)` and `(run_id, event_id)` on the normalized tables, so duplicates are structurally impossible, not just avoided by convention.

## What is missing

- The probe was not executed (overnight rules). No test asserts a full truncate-and-replay row-set equality for a long season.

## Verdict

Source-verified as lossless and duplicate-free; runtime not re-probed.
