# Stage 7: Replay read

Whether a reload of committed state reproduces the original rows exactly.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | replay cursor, ledger/event readers |
| Reachable | Yes | |
| Executed | source-verified (no probe) | |
| Effective | Yes | rows keyed by id and read in deterministic order |
| Observable | Yes | frame views and diffs |
| Settled/durable | Yes | |
| Repeatable | Yes | |

## Trace

- `readLedgerRows` orders by `tick, posting_id` (`snapshot-storage.ts:267-274`); `readEventRows` by `start_tick, event_id` (`277-284`).
- Replay diffs added/removed ids between frames (`replay-cursor.ts#diffAllIds`, `279-311`; `#formatFrameDiff`, `411-465`).
- Snapshot dedupe on `(run_id, tick, state_hash)` prevents duplicate timeline ids (`snapshot-storage.ts:77-82`; `run-store.ts:1224-1235` for day logs).

## What works

Deterministic ordering plus primary-key uniqueness means a replay yields each row once. This stage is fully functional.

## What is broken or missing

A rolled-back run keeps its retained ledger/event rows, so a replay/export of rows can include postings that are not in any surviving snapshot (see stage 8 and F-06-4).

## Fix

Bound row reads by the committed snapshot range when replaying, or expose the retained tail explicitly.
