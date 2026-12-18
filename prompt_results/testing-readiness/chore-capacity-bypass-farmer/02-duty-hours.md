# 02 - Duty hours

## Intent (docs)

- `lat.md/scheduler.md#Standing night automations`: standing rules are resolved at Night.
- `lat.md/scheduler.md#Capacity`: the overhead reserve rises with standing duties, and
  dispatch runs against the same budget `get_action_capacity` reports.
- `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`:
  `advanceStandingDuties` materialises due duties with seeded attendance inside the Night
  pass; `dutyHoursForWorkerOnDay` is day-scoped so hours are applied once.

## Source truth

- `src/farmbench/engine/workforce.ts#setStandingDuty` (lines 343-413) validates the care
  task, interval (1..MAX), worker existence and each assignee's availability/specialty at
  booking time, then stores a bounded rotation record.
- `src/farmbench/engine/workforce.ts#advanceStandingDuties` (lines 693-852) runs one
  due duty per interval, rotating one assignee at a time, rolling attendance, recording a
  completion, and for `no_show`/`late` docking morale/reliability/pay.
- `src/farmbench/engine/workforce.ts#dutyHoursForWorkerOnDay` (lines 948-974) sums
  non-`no_show` completion hours for the worker/day from `CARE_TASK_SPECS`.
- `src/farmbench/engine/workforce.ts#dutyHoursReservedForState` (lines 936-944) reserves
  `hours * assignees / interval` per duty; `overheadReserveHoursForState`
  (`src/farmbench/engine/scheduler/capacity.ts:514-545`) adds it to the daily overhead
  reserve, and `crewSlotsAfterReserves` reduces real crew hours by that reserve.
- `src/farmbench/engine/labor-system.ts` applies duty hours to the whole-day fatigue/pay
  cycle once at Night (`bookedHours` from `dutyHoursByOperator`).

## Runtime probe

`dutyHoursForWorkerOnDay` with one completed `vet` duty completion returns `2` hours
(the `CARE_TASK_SPECS.vet` hours).

## Assessment

Pass on the bypass question: duty hours are reserved from real capacity before dispatch,
are day-scoped, and are charged once. The reserve is conservative: it counts every
assignee while only one assignee completes per interval (P31-O1, no defect). The named
`schedulableCrewSlots` helper is a legacy, uncalled function that ignores the reserve
magnitude (P31-F3).
