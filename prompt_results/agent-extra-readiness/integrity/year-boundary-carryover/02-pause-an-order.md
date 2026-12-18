# Stage 2 - Pause an order

## What this stage is for

Pause a work order before day 365 so its TTL starts accumulating, then verify that the TTL is measured on continuous run days rather than on a crop-year day that resets.

## Traced path

1. Agent calls the `pause_work_order` tool (`src/farmbench/tools/registry/scheduler.ts`, tool entry at line 457).
2. Handler calls `src/farmbench/engine/scheduler/work-orders.ts#pauseWorkOrder` with `state.clock.day` and `state.clock.yearIndex` (tool lines 487-493).
3. `pauseWorkOrder` writes `status: paused_operator`, `pausedReason`, `pausedDay: day`, `pausedYearIndex: yearIndex` (`work-orders.ts` lines 811-834).
4. At Night, `createSchedulerSystem` calls `pausedDays(order, completedClock.day, completedClock.yearIndex)` (`src/farmbench/engine/scheduler/index.ts` lines 2354-2359).
5. `pausedDays` converts both stamps with `absoluteRunDay` when both year indexes exist (`carry-over.ts` lines 377-384), so a pause on year 0 day 350 is 16 days old at year 1 day 1, not 0.
6. The agent-visible observation repeats the same computation (`src/farmbench/engine/observe.ts#carryoverObservation` lines 3749-3784).

Every production pause writer was checked: `pauseWorkOrder` callers in `scheduler/index.ts` (lines 644, 870, 921, 948, 980, 1029, 1056), `machinery-system.ts` (lines 533, 545, 563, 580, 593) and the tool path all pass a real `clock.yearIndex`. `crop-completion.ts` line 1472 and `crop-completion-harvest.ts` line 731 also stamp both fields when they queue a cooling-blocked order.

## What works

- A pause created by the current tool surface carries both fields, so TTL and machine hold cross the boundary continuously.
- The Night path, the resume decision and the observation all share `pausedDays`, so they agree for stamped orders.
- `carryOverOwnerPause` deliberately keeps the original pause stamp while the owner is unavailable (`carry-over.ts` lines 451-465), so an owner pause cannot be refreshed to dodge the TTL.

## What is broken or missing for an agent

- **F-02 (Medium)**: `pausedDays` treats an order with a set `pausedDay` but no `pausedYearIndex` as same-crop-year: `Math.max(0, currentDay - order.pausedDay)` (`carry-over.ts` lines 374-379). Across the boundary that difference goes negative and clamps to 0, so a restored/legacy order restarts its 21-day TTL and its 5-day machine hold. The comment itself acknowledges "Legacy/restored orders may carry an absent year index with a set day". Because no restore or invariant path backfills the field (`src/farmbench/persistence/persisted-json.ts` lines 100-188 validates only collection shape; `src/farmbench/engine/state/invariants.ts#assertWorkOrders` lines 904-1063 never checks the pair), such an order can survive indefinitely: with `pausedDay` 360 it resets at every year boundary before reaching the cap.
- **F-13 (Low)**: `pausedKindForReason` and `isPausedKind` (`carry-over.ts` lines 295-315) have no production caller; the pause tool always passes the literal `'operator'`. A reason containing "weather" therefore never becomes a weather pause, despite the helper comment saying "Pause tools use this, never a literal".

## Fixes

- In `pausedDays`, do not fall back silently when `pausedDay` is set but `pausedYearIndex` is missing. Either accept a required `currentYearIndex` and treat the missing field as year 0 with an explicit clamp, or (preferred) backfill `pausedYearIndex` during restore and reject unpaired stamps in `assertWorkOrders`.
- Add an invariant: `pausedDay === null` iff `pausedYearIndex === null`, and `pausedYearIndex` is a non-negative safe integer.
- Either wire `pausedKindForReason` into `pause_work_order` or delete the two orphan helpers.

## Cross-references

- `lat.md/scheduler.md#Carry-over and resume`
- `lat.md/persistence.md`
- Findings: F-02, F-13
