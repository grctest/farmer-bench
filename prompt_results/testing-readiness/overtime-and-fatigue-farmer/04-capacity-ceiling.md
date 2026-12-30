# Capacity ceiling

## Scope

`workerAvailable` and scheduler capacity must refuse hours beyond the reserve.

## Design anchors (read first)

- `lat.md/scheduler.md#Capacity` — "The reserve floor `MIN_OVERHEAD_RESERVE_HOURS_PER_DAY` is 0.5, rising with headcount, fleet, livestock, standing duties, one-off chores, and net automation savings; `resolveOverheadReserveHours` allocates the daily reserve by phase window and `createSchedulerSystem` dispatches against the same budget reported by `get_action_capacity`."
- `lat.md/community-welfare.md#Owner work capacity` — owner hours and fatigue constraints without personal-life modelling.
- Source: `src/farmbench/engine/labor.ts#workerAvailable` (line 518), `#workerWithinDailyShiftCap` (line 575), `#recordOperatorHoursWorked` (line 613); `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (line 350), `#phaseCapacity` (line 470), `#overheadReserveHoursForState` (line 527), `#availableCrewHours` (line 611), `#crewSlotsAfterReserves` (line 764), `#schedulableCrewSlots` (line 779), `#availableSlotsFor` (line 665); `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` (line 275); `src/farmbench/engine/task-assignments.ts#TASK_OVERTIME_MULTIPLIER` (1.5); `src/farmbench/engine/labor-system.ts#DAILY_SHIFT_CAP_MULTIPLIER` (1.5).

## Source verification

- `workerAvailable` refuses a non-employed, injured, ill, on-leave, fatigued (`>= 90`) hand, and any request `hours > shiftHours * 1.5`.
- `workerWithinDailyShiftCap` accumulates `operatorHoursWorkedOnDay + choreHoursToday + requestedHours` against `shiftHours * 1.5`, so splitting one day into several chores cannot bypass the band.
- `phaseCapacity` computes `crewHours = windowHours * ((crew - 1) * effectiveCrewHoursFactor + fatigueMultiplier)`.
- `availableCrewHours` subtracts the reserve's phase share; `crewSlotsAfterReserves` returns 0 slots once crew-hours reach 0.
- `schedulableCrewSlots(effectiveCrew, reserveHoursPerDay)` is a legacy helper that returns `effectiveCrew` when the reserve is 0 and `max(1, effectiveCrew - 1)` for any positive reserve; it is **not** called by the scheduler or by `get_action_capacity` (callers are tests plus the public API barrel; the runtime path is `crewSlotsAfterReserves`).

## Runtime probe (seed `1`)

```text
assign_task 13h water_round -> OPERATOR_EXHAUSTED
  {"workerId":"W-CAP2","reason":"daily shift-hour limit would be exceeded; reduce hours or assign another worker","requestedHours":13,"maximumDailyHours":12}
assign_task 8h then 5h same day -> first OK; second OPERATOR_EXHAUSTED (requestedHours 5, maximumDailyHours 12)
```

Capacity with one hired skill-1 hand, 8 h shift, at the morning phase:

```text
capacityResources { crew: 2, bindableCrew: 2, effectiveCrewHoursFactor: 1, fatigueMultiplier: 1 }
phaseCapacity     { windowHours: 6, fieldHours: 5.497..., crewHours: 12 }
overheadReserveHoursForState = 1.86
availableCrewHours(capacity, 1.86) = 11.535
crewSlotsAfterReserves = { crewHours: 11.535, slots: 2 }
crewSlotsAfterReserves with reserve 1000 = { crewHours: 0, slots: 0 }
schedulableCrewSlots(2, 1.86) = 1;  schedulableCrewSlots(2, 0) = 2
get_action_capacity: crew 2, availableCrewHours 11.535, overheadReserveHours 1.86,
  ownerHoursCap 12, ownerOvertimeMultiplier 1.5, ownerHoursBudget 10
```

Scheduler dispatch against a reserve that consumes every crew-hour (`runScheduler`, 2 h per tick, active till order on `W-owner`, `overheadReserveHours: 1000`):

```text
status after dispatch queued, progressed 0
```

This matches the existing `p2-capacity-night-controls` test "a reserve that consumes all crew hours stops dispatch" (pass).

Fatigue effect on capacity:

```text
bindableCrew rested 2 -> fatigued 90 1
operatorQualifiedForOperation(state, "W-EX", "till") at fatigue 90 = false
```

## Observed state changes, rejection codes, score effect

| Attempt | Result |
|---|---|
| 13 h chore on an 8 h shift | `OPERATOR_EXHAUSTED` (state unchanged) |
| 8 h then 5 h same day | second call `OPERATOR_EXHAUSTED` (state unchanged) |
| request 12.1 h via `workerAvailable` | `false` |
| hand at fatigue 90 | `assign_task` `OPERATOR_EXHAUSTED`; `bindableCrew` 2 -> 1; scheduler qualification false |
| reserve >= phase crew-hours | `crewSlotsAfterReserves` slots 0; `runScheduler` leaves the order queued |
| owner | `OWNER_LABOR_COST_CENTS_PER_HOUR = 0`; owner band is 10 h budget, 12 h cap, 1.5x overtime; owner hours are unpriced, not unlimited |

Score effect: untaken hours do not debit cash directly, but each order tick accrues wages for the operator and lowers NAV through `wagesPayableCents`; the reserve floor also stops work orders from progressing, losing potential crop output/value.

## Status

- Evidence class: `source-verified` and `runtime-probed` (seed 1)
- Outcome: **supported** for `workerAvailable`, the 1.5x daily shift cap, and reserve-aware dispatch. Finding F3 is the legacy/unused `schedulableCrewSlots` helper, which ignores the reserve magnitude and is not the dispatch authority.

See [findings-and-fixes.md](findings-and-fixes.md) F3.

