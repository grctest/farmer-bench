# Stage 4 - Scheduling, capacity and standing duties

Stage verdict: **Partially functional**.

Standing duties persist and are budgeted in capacity, fatigue accrues, and night chores add a
night-work exposure with a next-night recovery. But the duty pass does not enforce the daily band
and the record cannot be cancelled.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Duty write | [[src/farmbench/engine/workforce.ts#setStandingDuty]] (312-390) persists `StandingDutiesState { duties, completions }` on `extendedSystems.standingDuties`; id is `DUTY-<task>-<herd\|farm>`, one per task+herd, `MAX_STANDING_DUTIES = 16`, interval 1-30 days (92-94). |
| Capacity budget | [[src/farmbench/engine/scheduler/capacity.ts#resolveOverheadReserveHours]] (746-765) adds `dutyHoursReservedForState` via [[src/farmbench/engine/workforce.ts#dutyHoursReservedForState]] (905-914) = `hours * assignees / interval`; published by `get_action_capacity` (registry/scheduler.ts:276-282). |
| Fatigue | [[src/farmbench/engine/labor.ts#fatigueGainForHours]] = `5 * max(0, hours - 8)` (147-155); [[src/farmbench/engine/labor.ts#updateWorkerDay]] accrues pay and fatigue (158-190). |
| Night recovery | [[src/farmbench/engine/labor-system.ts#createLaborSystem]] `nightFatigueAfterRecovery`: `+5 per exposure - 12`, floor 0 (100-110, 1157-1186). |
| Night chore booking | `assign_task` for `night_check`/`lambing_watch` sets `nightWorkExposure+1` and `nightWorkRecoveryDays: 1` (labor.ts:1390-1417). |
| Night window | [[src/farmbench/engine/labor-system.ts#createLaborSystem]] 594-598 reads `workWindowGateForOrder(state, 'night_work')`; the gate resolves to the `outdoor` window (work-windows.ts:331-338). |

## Findings

- **LW-03 (Medium)** - [[src/farmbench/engine/labor-system.ts#createLaborSystem]] 774-793:
  `bookedHours = max(operatorHoursWorkedOnDay, orderHours + dutyHours)`, so a day of 8 order hours
  plus 4 duty hours books 8, not 12; `advanceStandingDuties` never calls
  `workerWithinDailyShiftCap`, so the 1.5x band is not a gate for duty rounds. Fatigue is also
  added twice for the same hours (`dailyLaborCycle` at 180-185 and `updateWorkerDay` at 786-800),
  and when duty hours alone exceed the shift, `updateWorkerDay`'s own 1.5x overtime is paid on top
  of `dailyLaborCycle`'s overtime premium.
- **LW-04 (Low)** - `night_work` is not a night-specific gate and the night premium/exposure is
  booked whenever the chore is assigned.
- **LW-02 (Medium)** - no cancel action; an unavailable assignee keeps producing `no_show`
  completions each interval.
- **LW-10 (Low)** - `StandingDutyRecord.phase` is written `'morning'` (365) and never read; duties
  execute in the Night pass (delegation.ts:433).
