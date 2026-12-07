# Stage 2: Watermark read

Whether `readWatermarks` returns the authoritative committed cursor.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | engine-internal | |
| Reachable | Yes | called on every ledger/event persist |
| Executed | source-verified (no probe) | |
| Effective | Yes | reads the persisted `run_meta` values |
| Observable | No | |
| Settled/durable | Yes | `UPDATE` in the same transaction |
| Repeatable | Yes | |

## Trace

- `readWatermarks` selects `posting_watermark, event_watermark` for the run and defaults to 0 when absent (`snapshot-storage.ts:111-126`).
- The row is created at run open (`run-store.ts:329-331`); the columns are added by migration v5 (`migrations.ts:120-121`).

## What works

The reader returns the durable, committed cursor from the same `run_meta` row that the writer updates in the same transaction. This stage is fully functional.

## What is broken or missing

It has no agent-facing caller (F-07-4), and the value is a count rather than a row identity (F-07-1).

## Fix

Expose it read-only; consider storing the last committed id alongside the count.
