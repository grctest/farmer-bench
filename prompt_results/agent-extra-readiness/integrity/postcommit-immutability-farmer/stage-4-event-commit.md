# Stage 4: Event commit

Whether events, not just ledger postings, go through the same immutable append path.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | engine-internal | |
| Reachable | Yes | every snapshot commit with events |
| Executed | source-verified (no probe) | |
| Effective | Yes | event-id conflict check |
| Observable | Yes via replay event view | `replay-cursor.ts:162-172` |
| Settled/durable | Yes | `events` table |
| Repeatable | Yes | |

## Trace

- Insert: `INSERT INTO events (run_id, event_id, start_tick, payload_json, row_hash) ... ON CONFLICT (run_id, event_id) DO NOTHING` (`snapshot-storage.ts:174-183`).
- Conflict comparison throws `event ${id} changed after commit` (`209-220`).
- Read: `readEventRows` (`277-284`) verifies each row; the archive/event reader also verifies (`run-store.ts:880-889`).

## What works

Events use the identical append-and-verify mechanism as postings, keyed by `event_id`. This stage is fully functional.

## What is broken or missing

Same watermark blind spot as postings (F-06-2) and same legacy NULL-hash gap (F-06-1).

## Fix

As in stage 2 and stage 3.
