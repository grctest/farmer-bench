# 04 — Interruption point C: SIGKILL immediately after the Night commit

**Scenario:** `probes/scenario-night-committed-crash.ts`
**Evidence class:** `runtime-probed`

## Setup

1. Seed-1 bootstrap + two committed phases (tick 2 evening).
2. `endPhase(...)` computes the Night tick (tick 3).
3. `commitSessionPhase(session, 1, 'evening', 2, {kind:'phase_resolution'}, nightState)`
   commits it through the normal single-transaction path.
4. `process.kill(process.pid, 'SIGKILL')` before the following morning tick.

## Observed state after the hard kill

| Observation | Value |
|---|---|
| Latest committed snapshot | tick 3, day 1, **night** (`state_hash` `3da08b19…` raw) |
| Snapshot count | 4 (ticks 0, 1, 2, 3) |
| Day-log rows | 3 (ticks 0, 1, 2) |
| Ledger rows | 4 (`posting_watermark = 4`) |
| Night snapshots | 1 |
| `readSnapshotStates` revalidation | 4/4 OK |

The Night snapshot is durable and complete; the process died before the
morning tick ran.

## Recovery

Resuming from the committed tick-3 snapshot and advancing one phase to tick 4
yields canonical state hash `23f7d9e4a419af…`, **identical** to the clean
uninterrupted run at tick 4 — and the same 19 ledger posting ids. The Night
commit was not re-posted (ledger row count 19, not 4 + 16 + 16).

## Conclusion

A crash *after* the Night commit is clean: the commit is the point of
durability. Recovery starts from the committed Night frame and never re-runs it.
This is the expected complement to scenarios A and B.
