# Stage 2 - Watermark read

Trace `readWatermarks`; does it return the authoritative committed cursor?

## What works

`readWatermarks` (`src/farmbench/persistence/snapshot-storage.ts:111-126`) reads `posting_watermark` and `event_watermark` from `run_meta` - the same durable row the writer updates - defaulting to 0 for a run with no row. Because the reader and writer share the row and the writer runs in the store transaction, the value read is the last successfully committed cursor, never a speculative one.

Its only caller is `persistLedgerAndEvents` (`:150-152`), which uses it to decide the slice start for both arrays.

## What is missing

- `W-01`: no external caller; see stage 1.
- The cursor is a plain count, not a hash of the last row. `W-02` (stage 4) covers the consequence.

## Verdict

Functional: the cursor source is authoritative and durable.
