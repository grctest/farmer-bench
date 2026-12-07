# Stage 1: Orientation

Whether observation tools surface current watermark/cursor values before a commit.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | No | `readWatermarks` is internal only |
| Reachable | n/a for agent | `snapshot-storage.ts:111-126` |
| Executed | source-verified (no probe) | |
| Effective | n/a | |
| Observable | No | no consumer in tools or observation |
| Settled/durable | Yes (in `run_meta`) | `migrations.ts:120-121` |
| Repeatable | n/a | |

## Trace

- Watermark columns live on `run_meta`; the only reader is `persistLedgerAndEvents` (`snapshot-storage.ts:150-152`).
- The agent's replay views read committed snapshots (`replay-cursor.ts:75-102`), not the append cursor.

## What works

Committed state is inspectable through replay frames even though the cursor itself is not.

## What is broken or missing

The agent cannot see the append cursor or the retained-row tail, so it cannot distinguish committed from retained-but-rolled-back rows (F-07-4).

## Fix

Expose a read-only integrity summary with the cursor values and row counts.
