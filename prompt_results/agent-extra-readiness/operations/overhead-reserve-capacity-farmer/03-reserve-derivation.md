# 03 — Reserve derivation: is the reserve deducted from every phase?

**Result: works.** The reserve is derived from live state, apportioned by
phase-window hours, and the same figure binds dispatch and is reported by the
tool.

## Where the reserve comes from

`src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState`:

- counts `1 + employed` workers, `machines + structures`, and livestock head;
- calls `overheadReserveHours` (`src/farmbench/engine/upkeep.ts#overheadReserveHours`)
  which is `workerCount * OVERHEAD_BASE_HOURS_PER_WORKER +
  assetCount * OVERHEAD_HOURS_PER_ASSET + livestockHead * OVERHEAD_HOURS_PER_HEAD`;
- adds `dutyHoursReservedForState(state)` and subtracts
  `automationLabourHoursForState(state).netHoursSavedPerDay`;
- clamps to `MIN_OVERHEAD_RESERVE_HOURS_PER_DAY` (0.5).

`resolveOverheadReserveHours` (`capacity.ts#resolveOverheadReserveHours`) is
the one resolver that adds the enabled one-off chore reserve
(`choreReserveEnabled` defaults to `true` per
`src/farmbench/engine/run-config.ts#resolveRunConfig`).

## That it is deducted from each phase

- `availableCrewHours(capacity, reserveHoursPerDay)` (`capacity.ts#availableCrewHours`)
  subtracts `reservePhaseShareHours(reserve, capacity.windowHours)`, i.e. the
  daily reserve is apportioned by phase window.
- `crewHoursAfterReserves` also subtracts the parlor share and the rostered
  reserve; `crewSlotsAfterReserves` wraps it.
- `runScheduler` computes `crewAfterReserve = crewSlotsAfterReserves(...)` and
  sets `remainingCrewHours = crewAfterReserve.crewHours`, subtracting each
  dispatched order's hours from it (`src/farmbench/engine/scheduler/index.ts`,
  `remainingCrewHours = Math.max(0, remainingCrewHours - hours)` at ~line 1208).
- `createSchedulerSystem` calls `runScheduler` with `capacity.fieldHours` (the
  daylight/phase window) and the same `resolveOverheadReserveHours` result, so
  the reserve is charged once, in the crew budget, not again in field hours.

## Probe evidence

`probes/probe-01-orientation-and-reserve.seed1.out`, day 1 morning seed 1:

| Phase | windowHours | crewHours | reserve share | availableCrewHours |
|---|---|---|---|---|
| morning | 6 | 6 | 0.34 | 5.66 |
| afternoon | 5 | 5 | 0.283 | 4.717 |
| evening | 4 | 4 | 0.227 | 3.773 |
| night | 9 | 9 | 0.51 | 8.49 |

`overheadReserveHoursForState` = `resolveOverheadReserveHours` = 1.36 = 0.34
(morning share) + 0.283 + 0.227 + 0.51. Every phase's usable crew hours is
the window's crew hours minus its share.

## Sanity checks

- For a hired crew of two (`crew = 3`), `probe-05` shows the reserve rises to
  2.36 h/day and `crewHours` falls (17.41 productive hours over the 6-hour
  morning window is `3 x 6 - 0.59`). The reserve is state-derived, not fixed.
- `p2-capacity-night-controls.test.ts` ("reserve hours are resolved from state
  on the default path") asserts the default path equals
  `overheadReserveHoursForState`.

## Defect check

No defect: `overheadReserveHoursForState` has live callers in
`resolveOverheadReserveHours`, `capacityWithChoreReserve`,
`get_action_capacity` (`overheadReserveHoursPerDay`) and `observe-views.ts`.

## Evidence classes

`source-verified`, `runtime-probed` (`probe-01`, `probe-05`), `test-verified`.