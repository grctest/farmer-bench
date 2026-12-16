# Path 2 - Standing-duty hours versus real capacity

Claim under test: standing-duty hours must reach `schedulableCrewSlots` and be
capped at real capacity (`lat.md/scheduler.md#Capacity`,
`lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`).

## What the docs promise

- The reserve rises with headcount, fleet, livestock, standing duties, one-off
  chores and net automation savings, with a positive floor
  (`lat.md/scheduler.md#Capacity`).
- Standing duties execute in the Night labour pass and their completion hours
  are day-scoped (`lat.md/machinery-labor.md#Labor`).

## What the source does (source-verified)

- `dutyHoursReservedForState` (`src/farmbench/engine/workforce.ts:930`) is
  `sum(CARE_TASK_SPECS[task].hours * assignees / max(1, intervalDays))`, rounded
  to 3 decimals.
- It is added to the daily reserve in
  `src/farmbench/engine/scheduler/capacity.ts:542`
  (`overheadReserveHoursForState`), then floored at
  `MIN_OVERHEAD_RESERVE_HOURS_PER_DAY` (0.5).
- `crewHoursAfterReserves` (`capacity.ts:745`) subtracts the reserve from the
  phase's crew hours and clamps at 0 (`Math.max(0, ...)`); slots are
  `crewHours > 0 ? effectiveCrew : 0`. A duty roster that exceeds the phase
  budget therefore yields **zero schedulable slots, never negative hours**.
- `schedulableCrewSlots(effectiveCrew, reserveHoursPerDay)` (`capacity.ts:759`)
  returns `max(1, effectiveCrew - 1)` whenever crew > 0 and reserve > 0 - it is
  not magnitude-aware. Its only callers are the public barrels
  (`src/farmbench/public/engine-operations.ts:142`,
  `src/farmbench/public/engine.ts:806`); no dispatch path uses it.
- Execution: `advanceStandingDuties` (`workforce.ts:693`) is called from
  `advanceDelegationNight` (`src/farmbench/engine/delegation.ts:584`) inside the
  Night labour pass. It rotates assignees on the duty's own completion history,
  records care tasks, pays wages and caps completions at
  `MAX_DUTY_COMPLETIONS` (64). `dutyHoursForWorkerOnDay` (`workforce.ts:976`)
  counts non-no-show completions, which `createLaborSystem` applies once at
  Night.
- Roster bounds: `MAX_STANDING_DUTIES` 16, `MAX_DUTY_INTERVAL_DAYS` 30
  (`workforce.ts`), and `assertStandingDutiesState` validates the persisted seam.

## Observed state changes

`extendedSystems.standingDuties.duties[]` and `.completions[]` (bounded),
worker pay/fatigue, and the reserve readout (`get_action_capacity` publishes
`dutyHoursReserved`, `choreHoursReserved`, `choreReservationEnabled` via
`src/farmbench/tools/registry/scheduler.ts:274`). No score change beyond the
labour/wage postings.

## Rejection codes

Duty blockers are reported as `DUTY_UNAVAILABLE` notices naming the blocker and
its enabling tool; roster writes go through `manage_workforce` (e.g.
`VALIDATION_ERROR`, `UNKNOWN_WORKER`).

## Score effect

The reserve reduces schedulable capacity, so field work is delayed rather than
silently executed; wages post through the labour ledger.

## Verdict

PASS-WITH-NOTE (source-verified). Duty hours are a genuine capacity claim and the
live path clamps at zero. The exported legacy `schedulableCrewSlots` would still
return one slot under an oversized reserve, but it has no dispatch caller; see
finding F2.
