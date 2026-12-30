# 6. Wear, service and breakdown

## Scope

`machineHoursUntilService` at 100 h / 500 km, `machineMaintenanceCostCents` (condition-gain
quote floored at restored NAV), `breakdownHazard = min(.25, .01 + .15 × ((100 − condition)/100)
× min(1, hours/10))`, cap 0.6 under neglect/cold, breakdown readiness 2 days (5 if
condition < 20) with paused orders and `schedule_maintenance` recovery.

## Evidence matrix

| Stage gate | Public tool / symbol | Exact source | Handler | State mutation | Observation | Evidence |
|---|---|---|---|---|---|---|
| Hour service clock | `machinery.ts#machineHoursUntilService` | `100 - (engineHours - lastServiceEngineHours)` | tick | — | status `hoursUntilService`/`dueInHours` | source-verified |
| Km service clock | `machineServiceOverdue` / `MACHINE_SERVICE_DISTANCE_KM = 500` | `odometerKm >= 500` | tick | `odometerKm` via `applyMachineOdometer` every phase | status `odometerKm`/`dueInKm` | source-verified |
| Maintenance quote | `machinery.ts#machineMaintenanceCostCents` | `max(dealerRepairQuote(conditionGain), NAV gain)` | `runScheduledMaintenance` | `repairs` debit / `cash` credit | `MAINTENANCE_COMPLETED` / `MAINTENANCE_DEFERRED` | source-verified |
| Breakdown hazard | `machinery.ts#breakdownHazard` | `min(0.25, 0.01 + 0.15 × (100−c)/100 × min(1, hours/10))` | tick | — | — | source-verified |
| Neglect/cold cap | `machinery.ts#machineBreakdownProbability` | uplift capped at 0.6 | tick | — | — | source-verified |
| Breakdown state | `rollBreakdown` + tick | `outOfService: true`, `readyTick` after `readyTickAfterDays` (2, or 5 if condition < 20) | tick | `readyTick`/`outOfService`, pauses bound work orders | `MACHINE_BREAKDOWN` notice | source-verified |
| Recovery | `schedule_maintenance` (`machinery.ts:1733`, `phase: 'E'`) | books `maintenanceScheduled` | `runScheduledMaintenance` | service restores condition, resets hour/odometer clocks | `SERVICE_DUE` notice names `schedule_maintenance` | source-verified |

## Trace

- `machineHoursUntilService` returns 0 once 100 h elapsed since `lastServiceEngineHours`;
  `machineServiceOverdue` also trips on `odometerKm >= 500`.
  `runScheduledMaintenance` (Night) services machines that are explicitly scheduled or
  overdue, debits `machineMaintenanceCostCents`, restores condition to 100 and resets
  `lastServiceEngineHours`/`odometerKm`. Insufficient cash defers with `MAINTENANCE_DEFERRED`.
- `breakdownHazard` reaches its standalone 0.25 cap at condition 0 / 10+ hours;
  `machineBreakdownProbability` adds neglect uplift (overdue 100-hour clock + ledger debt) and
  cold-start risk, capped at 0.6. `rollBreakdown` is seeded on the `machinery` stream.
- A breakdown sets `outOfService` and a `readyTick` computed by `readyTickAfterDays`, pausing
  bound operator-held orders; the machine cannot bind new work (`MACHINE_OUT_OF_SERVICE`).

## Status

- Evidence: `source-verified`; runtime not probed.
- Outcome: **Fully functional** for the service/breakdown clock (source). No open finding in
  this stage beyond F-GT-01 (fuel distance) and F-GT-08 (resale basis).

