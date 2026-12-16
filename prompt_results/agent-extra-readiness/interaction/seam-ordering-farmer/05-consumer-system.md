# Stage 5 - Consumer system

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/scheduler/index.ts#runScheduler` reads the persisted
  field gate directly: `if (field === undefined || (!field.trafficable &&
  !trafficOverrideFor(order)) || infrastructureBlocksField(...)) continue;`
  (index.ts:1252-1259).
- It also re-checks trafficability on the resume path through the work-window
  gate and refuses a closed window with an actionable code
  (`lat.md/weather.md#Work windows`; `WORK_WINDOW_CLOSED` in field-work).
- `trafficOverrideFor(order)` lets an explicit override bypass the flag, so the
  read is not the only authority.

## What is broken or missing

- Because the consumer runs first, it sees the trafficability written at the previous tick. A field that became trafficable this tick still waits one phase; a field that just became untrafficable can still be worked this tick.
- The scheduler does not re-check `field.trafficable` after agronomy in the same tick, so nothing reconciles the stale gate.

## Fix

- If the stale read is unacceptable, reorder (stage 2). A cheaper fix is for agronomy to publish a pending verdict the scheduler can consult for orders not yet bound, but that splits the authority - prefer one order.
