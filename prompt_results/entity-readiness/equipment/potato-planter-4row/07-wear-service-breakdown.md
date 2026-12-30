# Stage 7 — Wear, service and breakdown

**Verdict: functional in source, with a missing breakdown notice (F-04, Low).**

Evidence class: **source-verified**. No runtime probe was run.

## Evidence matrix

| Gate | Observation | Source symbol | Class |
|---|---|---|---|
| Wear formula | `applyMachineWear` subtracts `min(5, hours × wearFactor × 0.1 × weatherMultiplier)` condition per period, persists `engineHours`, and records mud hours/wear delta when the multiplier > 1 | `src/farmbench/engine/machinery.ts#applyMachineWear` | source-verified |
| Wear factor | 0.5 in season, `COLD_WEAR_MULTIPLIER` (4) in the freezing season, uplifted by fuel quality and implement fouling | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | source-verified |
| Hours clock | `machineHoursUntilService = max(0, 100 − (engineHours − lastServiceEngineHours))` | `src/farmbench/engine/machinery.ts#machineHoursUntilService` | source-verified |
| Distance clock | `MACHINE_SERVICE_DISTANCE_KM = 500`; `machineServiceOverdue` is true at ≥ 500 km odometer or 0 hours remaining | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM`, `#machineServiceOverdue` | source-verified |
| Odometer | `applyMachineOdometer` runs every phase in every ruleset and adds `MACHINE_ODOMETER_KM_PER_HOUR` (10 km/h) of field progress | `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | source-verified |
| Service debit | `runScheduledMaintenance` (Night) is due at `maintenanceScheduled` or `machineServiceOverdue`; it debits `machineMaintenanceCostCents` (repair quote floored at NAV uplift), resets hours/odometer and heals condition | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`, `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` | source-verified |
| Service notice | `SERVICE_DUE` notice with `enablingTool: schedule_maintenance` | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | source-verified |
| Breakdown hazard | `breakdownHazard = min(0.25, 0.01 + 0.15 × ((100 − condition)/100) × min(1, hours/10))`; `machineBreakdownProbability` adds neglect and cold risk with a 0.6 cap | `src/farmbench/engine/machinery.ts#breakdownHazard`, `#machineBreakdownProbability` | source-verified |
| Breakdown outcome | On a roll: `outOfService: true`, `readyTick` from `repairDowntimeDays`, repair quote and a spill; the active order pauses `machine breakdown` and `MACHINE_GROUNDED` notice fires when grounded | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | source-verified |
| Observation | `buildObservation` machines block publishes `condition`, `grounded`, `available`, `readyTick`, `enablingTool: repair_machine`; paused order text names `repair_machine` | `src/farmbench/engine/observe-views.ts` | source-verified |

## Trace

- **Night wear pass:** iterates machines, finds the operating order, resolves
  weather, replaces fuel draw before wear, rolls breakdown, writes the new
  condition/hours/resale through `withRecomputedResale`.
- **Persisted state:** `condition`, `engineHours`, `lastServiceEngineHours`,
  `odometerKm`, `outOfService`, `readyTick`, `repairTimeDays`, `workshopJobId`,
  `mudWorkHours`, `appliedWearMultiplier`, `coldStartRiskPct`.
- **NAV:** a breakdown does not change `resaleValueCents` except through condition.

## Finding

- **F-04 (Low) — no `MACHINE_BREAKDOWN` notice is emitted.**
  `observe-alerts.ts` carries `MACHINE_BREAKDOWN` in both the notice→tool map
  (`repair_machine`) and `HIGH_SEVERITY_NOTICE_CODES`, but no source line in
  `machinery-system.ts` (or elsewhere) emits a notice with that code. A breakdown
  is still observable through `machine.outOfService`/`readyTick` and the paused
  work-order text, but an unbound/queued machine that breaks on Night leaves no
  inbox alert.
  Fix: emit one `MACHINE_BREAKDOWN` notice in the wear pass when `brokeDown` is
  true, naming `repair_machine` and the `readyTick`.
  Regression: +a forced breakdown yields exactly one `MACHINE_BREAKDOWN` notice;
  −a healthy tick emits none.