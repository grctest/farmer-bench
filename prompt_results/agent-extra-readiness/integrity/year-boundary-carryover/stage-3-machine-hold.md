# Stage 3: Machine hold

Hold a machine so `MACHINE_HOLD_DAYS` is keyed and elapsing.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Indirect | the hold follows a paused, bound machine |
| Reachable | Yes | |
| Executed | source-verified (no probe) | |
| Effective | Yes | `releaseStaleMachine` clears the binding |
| Observable | Yes | `stale` flag and machine binding |
| Settled/durable | Yes | persisted on the order |
| Repeatable | Yes | `reassignStaleMachine` re-binds |

## Trace

- `isStale` compares absolute paused days to `MACHINE_HOLD_DAYS` (`carry-over.ts:395-405`).
- `releaseStaleMachine` is called by the Night pass with the clock year (`scheduler/index.ts:2177-2181`); the order stays paused but loses `machineId` and gains `stale: true` (`carry-over.ts:413-425`).
- `reassignStaleMachine` is the way back (`435-454`).

## What works

The hold is measured in absolute days, so it survives day 365. This stage is fully functional.

## What is broken or missing

Off-by-one: strict `>` means the machine is held for 6 days (F-08-2).

## Fix

Use `>=` or update the documented value.
