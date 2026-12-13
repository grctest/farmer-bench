# Stage 5 - Machine hold

Is `MACHINE_HOLD_DAYS` honored before a held order can resume?

## What works

- `MACHINE_HOLD_DAYS = 5` (`src/farmbench/engine/scheduler/carry-over.ts:93`). `isStale` is true when a paused order's age is **strictly greater** than the hold (`pausedDays > MACHINE_HOLD_DAYS`, `:397-407`).
- The Night pass calls `releaseStaleMachine` on every carried paused order (`src/farmbench/engine/scheduler/index.ts:2301-2305`), which drops `machineId` and marks `stale: true` once the hold expires (`carry-over.ts:415-427`).
- A stale, machine-less pause can later claim a free compatible machine through `reassignStaleMachine` in the resume path (`carry-over.ts:437-456`; caller `scheduler/index.ts:1670-1685`), so the hold is a retention bound, not a permanent block.
- Resuming *within* the hold is allowed and desirable - the order keeps its machine and operator slot accounting.
- The hold interacts with `RESOURCE_HOLDING_STATUSES`: a paused order keeps its machine slot until release (`work-orders.ts:1724-1744`).

## What is broken or missing

- **`FB-07-03` (Low): the published remaining-days readout disagrees with the release by one day.** `carryoverObservation` reports `machineHoldRemainingDays = Math.max(0, MACHINE_HOLD_DAYS - age)` (`src/farmbench/engine/observe.ts:3147-3150`), so at age 5 it reports 0 while `isStale` (age > 5) still holds the machine until age 6. An agent that trusts 0 will expect the machine to be free a day early.
- The release only happens in the Night pass; if the Night tick were skipped by bankruptcy or a phase bug, the hold would not be enforced (no other caller releases stale machines).

## How to fix

- Report `Math.max(0, MACHINE_HOLD_DAYS + 1 - age)` or expose the absolute expiry day; document the `>` boundary.
- Move the stale release into a shared helper invoked wherever paused orders are reconciled, not only the Night carry-over block.

## Evidence

- `src/farmbench/engine/scheduler/carry-over.ts:93,397-456`; `src/farmbench/engine/scheduler/index.ts:1670-1685,2301-2305`; `src/farmbench/engine/observe.ts:3147-3150`; `src/farmbench/engine/scheduler/work-orders.ts:1724-1744`.
- `lat.md/scheduler.md#Carry-over and resume`.
- Runtime: not re-probed.
