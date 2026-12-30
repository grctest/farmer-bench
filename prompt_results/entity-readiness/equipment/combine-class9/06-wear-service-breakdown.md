# 06 — Wear, service and breakdown

## Scope

100 engine-hour / 500 km service clocks, maintenance cost, the breakdown
hazard, the 0.6 cap, out-of-service downtime and paused orders, and the
actionable recovery path.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Service clock | `machineHoursUntilService` = 100 − (engineHours − lastServiceEngineHours); `machineServiceOverdue` also true at `odometerKm >= 500` | `engine/machinery.ts#machineHoursUntilService`, `#machineServiceOverdue` | source-verified |
| Odometer | `MACHINE_ODOMETER_KM_PER_HOUR = 10`; `applyMachineOdometer` runs every tick in every ruleset | `engine/machinery-system.ts#applyMachineOdometer` | source-verified |
| Maintenance cost | `machineMaintenanceCostCents` = `dealerRepairQuoteCents(machine, 100 − condition, false)` floored at NAV uplift; `runScheduledMaintenance` debits `repairs`/`cash` once and restores condition to 100, resets hours and odometer | `engine/machinery.ts#machineMaintenanceCostCents`, `engine/machinery-system.ts#runScheduledMaintenance` | source-verified |
| Service gate | `machineCapabilityVerdict` returns `DUE_SERVICE` when overdue (enabling `schedule_maintenance`); scheduler pauses active work; `schedule_maintenance` refuses when not due (`SERVICE_NOT_DUE`) | `engine/scheduler/machine-capability.ts`, `tools/registry/machinery.ts#schedule_maintenance` | source-verified |
| Breakdown hazard | `min(0.25, 0.01 + 0.15 × ((100 − condition)/100) × min(1, hours/10))`; `hours == 0` → 0 | `engine/machinery.ts#breakdownHazard` | source-verified |
| Caps | `machineBreakdownProbability` adds neglect and cold risk, caps at 0.6 | `engine/machinery.ts#machineBreakdownProbability` | source-verified |
| Breakdown result | Night wear sets `outOfService: true`, `readyTick`, `repairTimeDays`, `partsStatus`, `workshopJobId`; the scheduler pauses bound orders; `MACHINE_BREAKDOWN` notice names `repair_machine` | `engine/machinery-system.ts`, `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` | source-verified |
| Downtime | `machineRepairQuote` uses `repairDowntimeDays({conditionGain:20, express:false, partsInStock, peakSeason, vendor:'dealer'})` = 2 base + (0 / 2 / 5) parts, max 7; there is no condition<20 branch | `engine/machinery.ts#repairDowntimeDays` | source-verified (C9-11) |
| Recovery | `completeReadyRepairs` clears `outOfService` at `readyTick` and resumes persisted `repairResumeWorkOrderIds` for operator-held orders | `engine/machinery-system.ts#completeReadyRepairs` | source-verified |
| Routine vs breakdown recovery | Routine service: `schedule_maintenance`; breakdown: `repair_machine` (not `schedule_maintenance`) | both registries | source-verified |

## Findings

- **C9-11 (Low):** downtime has no “5 days if condition <20” branch; it is
  2-day base plus parts delay.
- Note: the prompt names `schedule_maintenance` as the breakdown recovery;
  the engine’s own map uses `repair_machine` for `MACHINE_BREAKDOWN` and
  `schedule_maintenance` for `DUE_SERVICE`/`SERVICE_DUE`.

## Status

- Service clocks, costs, breakdown hazard/cap, out-of-service/pause and
  recovery: **source-verified**.
- Runtime: not probed.
