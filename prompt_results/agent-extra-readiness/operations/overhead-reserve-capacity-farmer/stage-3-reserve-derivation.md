# Stage 3 - Reserve derivation

Is `overheadReserveHoursForState` deducted from every phase's usable hours?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `overheadReserveHours` in the capacity payload. |
| Reachable | Yes | Via `resolveOverheadReserveHours`. |
| Executed | Yes | Scheduler and tool both call it. |
| Effective | Partial | Deducted, but always with the non-peak season phase. |
| Observable | Yes | Reported over the tool. |
| Settled/durable | N/A | Derived per tick. |
| Repeatable | Yes | Deterministic. |

## Trace

- **Definition:** `capacity.ts#overheadReserveHoursForState(state, phase = 'field')` (488-519). It sums `overheadReserveHours({ phase, workerCount, assetCount, livestockHead })`, standing duties, subtracts automation net savings, floors at `MIN_OVERHEAD_RESERVE_HOURS_PER_DAY` (0.5).
- **Season multiplier:** `engine/upkeep.ts#overheadReserveHours` (84-103) applies `PEAK_PHASE_MULTIPLIER` (1.5) when `phase` is `planting`, `harvest` or `calving` (`PEAK_UPKEEP_PHASES`, 66-70).
- **Live callers:** `capacity.ts#capacityWithChoreReserve` (672), `#resolveOverheadReserveHours` (698), `tools/registry/scheduler.ts` 284, `engine/scheduler/index.ts` 758 (through `resolveOverheadReserveHours`). None passes a season phase.
- **Deduction:** `availableCrewHours(capacity, reserve)` (572-584) apportions by window; `crewSlotsAfterReserves` (620-628) then returns slots.
- **Source symbol:** `src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState`.
- **Evidence class:** source-verified.

## Result

Partial. The reserve is deducted from usable crew hours in every phase window (`reservePhaseShareHours`, 557-569), but the peak-season multiplier documented in `lat.md/machinery-labor.md#Hiring, morale, and comp` ("multiplied by 1.5 in planting, harvest and calving") never applies to the live reserve because no caller supplies the current season phase (finding F11-1).
