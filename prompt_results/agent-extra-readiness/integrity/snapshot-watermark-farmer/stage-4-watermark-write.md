# Stage 4: Watermark write

Whether `writeWatermarks` is atomic with the row append so no gap or double advance occurs.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | engine-internal | |
| Reachable | Yes | end of `persistLedgerAndEvents` |
| Executed | source-verified (no probe) | |
| Effective | Yes | `UPDATE run_meta` in the same transaction as inserts |
| Observable | No | |
| Settled/durable | Yes | single SQLite transaction |
| Repeatable | Yes | |

## Trace

- Rows are inserted first, then `writeWatermarks` is called with the new array lengths (`snapshot-storage.ts:184-229`).
- The whole sequence runs inside `commitPhaseImpl`'s transaction (`run-store.ts:1192-1210`).

## What works

Because rows precede the cursor inside one transaction, a crash cannot leave the cursor ahead of the rows (which would skip rows). A crash before the cursor leaves it behind, causing an idempotent rescan. No gap or double advance is possible. This stage is fully functional.

## What is broken or missing

`writeWatermarks` does not check that the `UPDATE` matched a row (F-07-5), and the cursor is a length, not an identity (F-07-1).

## Fix

Assert `changes === 1`; store the last committed id.
