# Stage 3 - Machine hold

## What this stage is for

Hold a machine on a paused order and confirm that `MACHINE_HOLD_DAYS` is keyed to a continuous run-day age, elapses across day 365, and actually frees the resource.

## Traced path

1. A pause keeps `machineId` bound (`src/farmbench/engine/scheduler/work-orders.ts#pauseWorkOrder`, lines 811-834).
2. Every Night, `createSchedulerSystem` runs `releaseStaleMachine` for each paused order (`src/farmbench/engine/scheduler/index.ts` lines 2374-2378).
3. `releaseStaleMachine` -> `isStale` -> `pausedDays` (`src/farmbench/engine/scheduler/carry-over.ts` lines 388-417). With `pausedYearIndex` present, age is absolute-day based and crosses the boundary.
4. Releasing nulls `machineId` and sets `stale: true`.
5. Later the same scheduler pass, `resumeWeatherPausedOrders` can hand a free machine back to a stale weather/zone-blocked order through `reassignStaleMachine` (`scheduler/index.ts` lines 1734-1764, `carry-over.ts` lines 423-442).
6. The observation surfaces `machineHoldRemainingDays` (`src/farmbench/engine/observe.ts` lines 3766-3768).

## What works

- With both year fields present, the hold ages monotonically across the boundary: a pause on year 0 day 361 is 4 days old at year 0 day 365, 5 at year 1 day 1 and 6 at year 1 day 2, at which point `isStale` turns true.
- The release runs unconditionally in the Night carryover block (it is not gated by `fieldHours`), so a zero-hour Night still expires the hold.
- Releasing only the machine while keeping the order paused is the documented behaviour; resuming requires a compatible free machine again.

## What is broken or missing for an agent

- **F-03 (Medium)**: `releaseStaleMachine` clears only `machineId`. `configuredAttachmentId` stays on the order, and `src/farmbench/engine/scheduler/work-orders.ts#boundAttachmentIds` counts that attachment as committed for every `RESOURCE_HOLDING` status, which includes all paused statuses (lines 1759-1822). The activation path refuses another order that needs the same implement (`src/farmbench/tools/registry-work-order-activation.ts` line 1020). So the "machine hold expired" event does not free the implement. `powerUnitId` is likewise left behind, though it is not counted as a slot.
- **F-10 (Low)**: `isStale` uses `pausedDays(...) > MACHINE_HOLD_DAYS` (`carry-over.ts` line 396), so the hold lasts six day-changes, while `machineHoldRemainingDays` reports 0 at age 5 (`observe.ts` line 3768). Worse, `reassignStaleMachine` re-binds a machine to the same still-paused order in the same or next pass whenever one is free, so the cap only bites under machine scarcity.
- **F-11 (Low)**: `stale` is never cleared. `resumeWorkOrder` (`work-orders.ts` lines 837-862) spreads the order and clears only pause fields, so a resumed active order keeps `stale: true` in the observation (`src/farmbench/engine/observe-views.ts` line 4848).
- **F-02**: a paused order restored without `pausedYearIndex` restarts the hold at the boundary and may never release its machine.

## Fixes

- In `releaseStaleMachine`, also clear `configuredAttachmentId`, `configuredHeaderId` and `powerUnitId` (or move them into the same released-binding helper used by `withReleasedBindings`).
- Compare with `>=` if the constant is meant as a five-day hold, and compute the observation remaining days with the same comparator.
- Reassign a machine only after the resume decision says `resume`, not before it.
- Clear `stale` in `resumeWorkOrder`/`activateWorkOrder`.
- Backfill the pause year on restore (see Stage 2).

## Cross-references

- `lat.md/scheduler.md#Carry-over and resume`
- `lat.md/machinery-labor.md#Machinery, labor, and stores#Inputs and upkeep`
- Findings: F-02, F-03, F-10, F-11
