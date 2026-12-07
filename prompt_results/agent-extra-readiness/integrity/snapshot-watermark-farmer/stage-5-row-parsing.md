# Stage 5: Row parsing

Whether replay reads exactly the rows in the committed range.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | replay and ledger readers |
| Reachable | Yes | |
| Executed | source-verified (no probe) | |
| Effective | Yes for committed rows | deterministic order + unique keys |
| Observable | Yes | frame views |
| Settled/durable | Yes | |
| Repeatable | Yes | |

## Trace

- `readLedgerRows`/`readEventRows` order by tick then id and verify per-row digests (`snapshot-storage.ts:266-284`).
- Replay frames come from snapshots, and `parseSnapshotRow` verifies each (`snapshot-storage.ts:328-350`; `replay-cursor.ts:83-99`).
- No duplicate row is possible: primary keys are `(run_id, posting_id)` and `(run_id, event_id)`.

## What works

Each committed row is returned exactly once in a stable order. This stage is fully functional.

## What is broken or missing

Reads are not bounded by a cursor or snapshot range, so retained rows from rolled-back commits are also returned (F-07-2).

## Fix

Bound reads by the surviving commit range when replaying.
