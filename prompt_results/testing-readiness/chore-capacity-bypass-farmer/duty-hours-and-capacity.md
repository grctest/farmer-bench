# Path: duty hours and crew capacity

Scope: whether standing-duty hours reach capacity and are capped by it. Docs:
`lat.md/scheduler.md#Standing night automations`, `#Capacity`,
`lat.md/community-welfare.md#Owner work capacity`.

## Duty reserve

- Standing duties persist in `extendedSystems.standingDuties` (duties and
  completions), bounded by `MAX_STANDING_DUTIES = 16` and
  `MAX_DUTY_COMPLETIONS = 64`
  (`src/farmbench/engine/workforce.ts`, documented in
  `lat.md/scheduler.md#Standing night automations`).
- `dutyHoursReservedForState` (`workforce.ts:905-913`) sums
  `CARE_TASK_SPECS[task].hours * assignees / intervalDays`.
- The capacity reserve includes it:
  `(computed + dutyHoursReservedForState(state) - netAutomationHours) * 1000`
  (`src/farmbench/engine/scheduler/capacity.ts:561`), then
  `resolveOverheadReserveHours` allocates it by phase.
- Completed duty hours are charged once at Night
  (`dutyHoursForWorkerOnDay`, `workforce.ts:916-942`;
  `labor-system.ts:685-694`, `:769-774`).

## Slots

`schedulableCrewSlots(effectiveCrew, reserveHoursPerDay)`
(`capacity.ts:700-713`) returns 0 for no crew, `effectiveCrew` when the reserve
is zero, and otherwise `max(1, effectiveCrew - 1)`. `crewSlotsAfterReserves`
(`:685-693`) derives slots from the hours left:
`slots = crewHours > 0 ? effectiveCrew : 0`.

The lat doc is explicit: "A held reserve reduces crew hours, not the
headcount: a one-hand farm still gets its single binding as long as productive
hours remain." So the reserve's magnitude is enforced through
`availableCrewHours` (`:620-628`) and the phase hour budget, not through the
slot count.

## Assessment

PASS with a note (F3): a duty roster consuming more than one crew's hours does
not reduce `schedulableCrewSlots` below `effectiveCrew - 1`; the over-booking
is bounded by the hours budget instead. That matches the documented design, but
callers must not read `schedulableCrewSlots` alone as "all duties are covered".

Runtime behaviour not re-probed.
