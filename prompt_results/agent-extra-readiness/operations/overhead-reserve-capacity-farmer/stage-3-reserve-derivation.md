# Stage 3 - Reserve derivation

`src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState` (`capacity.ts:533`).

## Live caller chain

- `capacity.ts#resolveOverheadReserveHours` (`:746`) -> uses it when no explicit override (`:764`), adding chore hours when enabled.
- `src/farmbench/engine/scheduler/index.ts#runScheduler` -> `resolveOverheadReserveHours(state, effectiveResources)` (`index.ts:734`) -> `crewSlotsAfterReserves` (`:735-741`) -> `crewHoursBudget`/`bookingCrewSlots` used by the dispatch loop.
- `src/farmbench/tools/registry/scheduler.ts#get_action_capacity` -> `resolveOverheadReserveHours` (`:212`) and `overheadReserveHoursForState` (`:283`).
- `src/farmbench/engine/herd-work.ts:223-226` for intensive herd work.
- Public barrel re-exports (`public/engine.ts:664`, `public/engine-operations.ts:137`) for external callers.

## Is it deducted from every phase's usable hours?

Yes, once. `availableCrewHours(capacity, reservePerDay)` subtracts `reservePhaseShareHours(reservePerDay, windowHours)` = reserve * window/24 (`capacity.ts:616-630`, `:602-614`), and `crewHoursAfterReserves` additionally removes roster claim and parlor hours (`:635-652`). `crewSlotsAfterReserves` collapses slots to 0 only when no productive hours remain (`:685-693`). The scheduler comment at `index.ts:728-733` states explicitly that this is the one place the reserve is charged and the field-hour window is not reduced a second time.

## Derivation inputs

`capacity.ts:533-563`: worker count (owner + employed), asset count (machines + structures), livestock head, rostered duty hours, minus net automation labour savings, floored at `MIN_OVERHEAD_RESERVE_HOURS_PER_DAY = 0.5` (`:526`). A phase argument lets callers derive a phase-specific figure; the scheduler uses the default `'field'`.

## What works

The reserve is state-derived, never caller-supplied by default, has a positive floor, and the same derived figure binds dispatch and is published to the agent. This matches `lat.md/scheduler.md#Capacity`.

## What is missing

Nothing found in this stage; the chore reserve is opt-in (`state.runConfig?.choreReserveEnabled ?? FARMBENCH_CHORE_RESERVE=1`, `capacity.ts:760-765`) and is surfaced by the tool as `choreReservationEnabled`.
