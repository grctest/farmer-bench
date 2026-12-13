# Stage 4 - Watermark write

Trace `writeWatermarks`; is it atomic with the row append so no gap or double advance occurs?

## What works

- `writeWatermarks` (`snapshot-storage.ts:129-140`) updates `run_meta` after the append loop, inside `persistLedgerAndEvents`, which itself runs inside `commitPhase`'s transaction (`run-store.ts:1192-1202`). A failed append or a failed snapshot insert rolls the watermark back with the rows, so there is no gap.
- The append loop inserts or reconciles every row in `[watermark, length)` before the watermark advances (`snapshot-storage.ts:184-229`); there is no early return between the loop and the update.
- On a retry with unchanged state the loop is empty and the same watermark is rewritten - a no-op, not a second advance.
- On rollback (`truncateRunAfterImpl`, `run-store.ts:1085-1115`) the watermark is reset to 0 in the same transaction that deletes the post-checkpoint rows, so the next commit rescans idempotently.

## What is missing

- `W-02` (Low): the cursor is a count and is never checked against the content of the prefix it assumes. The persist loop starts at the watermark, so if a row *inside* the prefix were ever rewritten (in-memory code avoids this today - see the sibling post-commit audit), the write path would not notice; only the read-side row hashes verify stored rows. A defensive `last_row_hash` column in `run_meta`, compared on each commit, would close it.

## Exact fix

Persist the hash of the last committed posting/event with the watermark and verify it before appending; expose both on the reader slice (`W-01`).

## Verdict

Atomic and exactly-once; prefix verification is defensive hardening only.
