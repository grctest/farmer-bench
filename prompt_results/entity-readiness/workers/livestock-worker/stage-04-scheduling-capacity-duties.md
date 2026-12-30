# Stage 04 — Scheduling, capacity and standing duties

Prompt section 3.4: does `setStandingDuty` persist daily duties from the allowed set, does
capacity budget their hours, does `updateWorkerDay` accrue fatigue, and do
`night_check`/`lambing_watch` add `night_work` exposure visible at scheduling time with a
next-day recovery path?

## Evidence matrix

| Check | Source behaviour | Symbol | Evidence |
|---|---|---|---|
| Duty set | `roster` accepts any `isCareTask` value; the documented 11 (feed, water, bedding, clean, vaccinate, deworm, foot_trim, shear, inspect, dispose, vet) pass, but so do `pen_cleaning`, `milking`, `tank_check`, `breeding`, `pond` | `tools/registry/workforce.ts#workforceToolEntries` (roster), `care.ts#CARE_TASKS` | source-verified |
| Duty persistence | `setStandingDuty` writes an `id = DUTY-<task>-<herd|farm>`, `assignees`, `intervalDays` (1..30), `lastDoneYearIndex/Day`, `phase`; one record per (task, herd), ≤16 duties | `workforce.ts#setStandingDuty` | source-verified |
| Availability/cap gate | roster write calls `careTaskBlocker` for every assignee (unknown worker, skill floor, specialty, `workerAvailable(hours)`) | `workforce.ts#setStandingDuty` | source-verified |
| Capacity budget | `dutyHoursReservedForState` = sum(hours × assignees / interval); added into `resolveOverheadReserveHours` and published as `dutyHoursReserved` on the scheduler readout | `workforce.ts#dutyHoursReservedForState`, `scheduler/capacity.ts` (~line 555) | source-verified |
| Fatigue | `updateWorkerDay` adds `fatigueGainForHours(hours)` (5 × max(0, hours−8)); `dailyLaborCycle` adds the night fatigue; `nightFatigueAfterRecovery` charges +5 per night exposure then −12 recovery | `labor.ts#updateWorkerDay`, `labor-system.ts#dailyLaborCycle`, `#nightFatigueAfterRecovery` | source-verified |
| Night chores | `TASK_KIND_SPECS.night_check` (2h, minSkill 0.3, critical, 1.25 night premium); `lambing_watch` (4h, minSkill 0.6, critical, 1.25) | `task-assignments.ts#TASK_KIND_SPECS` | source-verified |
| Night exposure at assignment | `assign_task` increments `nightWorkExposure` + sets `nightWorkRecoveryDays = 1` for a non-no-show night chore, and publishes `nightWorkExposure` in the observation crew readiness | `tools/registry/labor.ts` (~1414), `observe.ts#CrewReadinessObservation` | source-verified |
| Recovery path | next Night pass consumes one recovery day, clears the exposure at 0, applies the fatigue debit, and clears `nightExposureCount` on the seam | `labor-system.ts` (~959–990, ~1170) | source-verified |
| Duty hours paid once | `dutyHoursForWorkerOnDay` reads completions for the completed day (`status !== 'no_show'`); the labor Night pass adds them to `hoursByOperator` only at Night so they are paid/fatigued once | `workforce.ts#dutyHoursForWorkerOnDay`, `labor-system.ts` (~700–715) | source-verified |
| Night-work window | `workWindowGateForOrder(state, 'night_work')` maps through `workWindowOperationForOrder` to `'outdoor'` (smoke/lightning), not to `nightLights` | `labor-system.ts` (~611), `work-windows.ts#workWindowGateForOrder` | source-verified |

## Notes

- The `night_work` gate does **not** consult `capacityResourcesForState.nightLights`, so a
  farm with no installed lights still gets full night-chore exposure and fatigue; the
  published `nightLights` resource only gates Night *field* hours in `phaseCapacity`
  (LW-05, Medium).
- `advanceStandingDuties` is called from `advanceDelegationNight`, which on a hired-crew Night
  tick runs exactly once (the labor system passes `delegationAdvanced = true` so it does not
  re-run). Owner-only farms cannot hold a roster because assignees must resolve to real
  workers.
- `setStandingDuty` does not reject a duty whose `intervalDays * roster-hours` exceeds a hand's
  shift; the capacity reserve (`dutyHoursReservedForState`) still claims the average daily
  hours, so the readout is honest even when the per-day load is heavy.

## Stage verdict

**Partially functional** (source-verified). The duty roster, capacity reserve, fatigue and
night recovery are live; the `nightLights` prerequisite is missing from the night chore path
(LW-05).
