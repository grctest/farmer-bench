# 04 - Capacity ceiling

## Intent (docs)

`lat.md/scheduler.md#Capacity`: `availableCrewHours` and `schedulableCrewSlots` convert
resources into slots; `overheadReserveHoursForState` holds back a reserve; dispatch runs
against the same budget that `get_action_capacity` reports. `lat.md/community-welfare.md#Owner
work capacity`: owner hours and fatigue constrain work; hired workers follow a whole-day
fatigue cycle.

## Source truth

- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` derives crew from
  employed hands (ramp-adjusted), machines/trucks from the serviceable fleet.
- `src/farmbench/engine/scheduler/capacity.ts#crewSlotsAfterReserves` (lines 751-759) is the
  live path: `crewHoursAfterReserves` reduces the real hour budget by the reserve, and
  slots are zero when no crew hours remain.
- `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` (lines 766-779) is the
  legacy helper: when a reserve exists it returns `max(1, effectiveCrew - 1)` regardless of
  the reserve's magnitude, so a 0.5-hour reserve and a 100-hour reserve give the same slot
  count, and a positive crew can never reach zero slots. The docblock says new callers
  should use `crewSlotsAfterReserves`; a repository search finds no caller outside its own
  module.
- `src/farmbench/engine/labor.ts#workerAvailable` (lines 499-510) refuses a single
  assignment above `shiftHours * 1.5`, and `#withinOperatorDailyShiftCap` refuses a day's
  cumulative hours above the same band. Dispatch and the hourly tool paths re-check the
  day cap (`scheduler/index.ts`, `task-assignments.ts#planChore`, `field-work.ts:1185-1199`,
  `animal-care.ts:178-179`, `registry-livestock.ts:1374-1375`).
- `src/farmbench/engine/scheduler/capacity.ts#fatigueCapacityMultiplier` floors fatigue at
  0.5 and excludes grounded units before the floor.

## Runtime probe

```
schedulableCrewSlots(crew=10, reserve=0): 10
schedulableCrewSlots(crew=10, reserve=0.5): 9
schedulableCrewSlots(crew=10, reserve=100): 9
schedulableCrewSlots(crew=1, reserve=0.5): 1
schedulableCrewSlots(crew=0, reserve=0.5): 0
```

## Assessment

The live dispatch path is correctly reserve-bounded. The named legacy helper is not: it
cannot represent a reserve larger than one crew-day and always leaves one slot. It is
uncalled today (Low, P30-F2), but it is a public engine export and a trap for a future
caller.
