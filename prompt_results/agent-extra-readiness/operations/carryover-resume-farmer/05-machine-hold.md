# Stage 5 — Machine hold

Question: is `MACHINE_HOLD_DAYS` honored before a held order can resume?

## What works

- **source-verified** `MACHINE_HOLD_DAYS = 5` (carry-over.ts:87) and `isStale` returns
  `pausedDays(...) > MACHINE_HOLD_DAYS` for paused orders (:388-398).
- **source-verified** the Night pass calls `releaseStaleMachine` each night
  (`scheduler/index.ts:2378`), which clears `machineId` and sets `stale: true` once the hold
  expires, so a resumed order must rebind a compatible machine
  (`reassignStaleMachine`, carry-over.ts:423).
- **source-verified** `isStale` is the shared predicate (also used for observation countdown).

## Gaps

- The boundary is strict `>`: a machine is held through day 5 and released on day 6, while the observation countdown at `observe.ts:3767` reports `MACHINE_HOLD_DAYS - age` (0 at day 5). The published countdown and the release rule disagree by one day at the boundary.

## Fix

- Use one comparator (`age >= MACHINE_HOLD_DAYS`) for both `isStale` and the published countdown.
