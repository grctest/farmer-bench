# 06 — Wear, service and breakdown

**Stage verdict: Partially functional (source-verified).** The service clocks,
service quote, breakdown hazard, 0.6 cap, out-of-service set and order pause are
real; the prompt's `condition < 20 → 5 days` breakdown rule is not implemented
(downtime is parts/season-derived) and the recovery tool is `repair_machine`,
not `schedule_maintenance` (CC7-05).

## Evidence matrix

| Gate | Finding | Evidence | Class |
|---|---|---|---|
| Service clocks | 100 engine-hours (`MACHINE_SERVICE_INTERVAL_HOURS`) and 500 km (`MACHINE_SERVICE_DISTANCE_KM`); `machineServiceOverdue` on either | `engine/machinery.ts#machineHoursUntilService`, `#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM`, `#machineServiceOverdue` | source-verified |
| Service price | `machineMaintenanceCostCents` = max(dealer repair quote for full restore, NAV restored by `withRecomputedResale(…,100)`) | `engine/machinery.ts#machineMaintenanceCostCents` | source-verified |
| Night service | `runScheduledMaintenance` runs at Night, pays the same quote, resets `lastServiceEngineHours` and `odometerKm`, defers if cash short | `engine/machinery-system.ts#runScheduledMaintenance` | source-verified |
| Breakdown hazard | `min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))`; zero hours → 0 | `engine/machinery.ts#breakdownHazard` | source-verified |
| Neglect / cold cap | `machineBreakdownProbability` adds neglect uplift and cold risk, capped at 0.6 | `engine/machinery.ts#machineBreakdownProbability`; `engine/machinery-system.ts` | source-verified |
| Cold risk | `coldStartFailureRisk(winter, freezing)` = 0.25 with summer diesel; header curve `headerBreakageHazard` | `engine/machinery.ts#coldStartFailureRisk`, `#headerBreakageHazard`; `machinery-system.ts` | source-verified |
| Breakdown effect | sets `outOfService: true`, `readyTick: readyTickAfterDays(clock.ticks, repairQuote.days)`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`; pauses bound orders (`pausedReason: 'machine breakdown'`) | `engine/machinery-system.ts` (Night wear pass + order map); `engine/scheduler/work-orders.ts#pauseWorkOrder` | source-verified |
| Downtime days | `repairDowntimeDays(conditionGain 20)` = 2 (in stock) or 2+5 at peak / 2+2 off-peak — **not** a condition threshold | `engine/machinery.ts#repairDowntimeDays`, `#repairPartsDelayDays` | source-verified |
| Recovery | `repair_machine` clears the downtime at `readyTick`; `schedule_maintenance` is routine-service only and preserves pending repair downtime | `tools/registry/machinery-repair.ts`; `engine/machinery-system.ts#runScheduledMaintenance` | source-verified |
| Odometer | `applyMachineOdometer` runs on every phase (unconditional Night pass) and resets on service | `engine/machinery-system.ts#applyMachineOdometer` | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tools | `get_machinery_status`, `schedule_maintenance`, `repair_machine`, `activate_work_order` |
| Registration | `machineryToolEntries` (`schedule_maintenance`, order 47), `repairToolEntries` (`repair_machine`, order 46) |
| Schema | `repair_machine` hand-written TypeBox schema; `schedule_maintenance` fallback keys include `machineId` |
| Handler | breakdown is engine-mutated; `schedule_maintenance` sets `maintenanceScheduled`; `repair_machine` sets `outOfService`/`readyTick` until done |
| Engine mutation | Night pass condition loss, `outOfService`, `readyTick`, `workshopJobId`, `repairResumeWorkOrderIds` |
| Scheduler / Night | `createMachinerySystem` Night; `runScheduler` re-checks `machineCapabilityVerdict` on resume; `repairResumeWorkOrderIds` persisted |
| Persisted state | `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`, `lastServiceEngineHours`, `odometerKm`, `mudWorkHours`, `coldStartRiskPct` |
| Observation | `get_machinery_status` (`hoursUntilService`, `dueInKm`, `grounded`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`); alerts `SERVICE_DUE`, `machine:condition_service`; notices `MACHINE_GROUNDED`, `FROZEN_GROUND`, `MAINTENANCE_DEFERRED` |
| Ledger / NAV | `schedule_maintenance` posts `repairs` debit + `cash` credit; breakdown itself posts no cash (time only), repairing later does |
| Invariants | condition 0..100, non-negative hours/km, `readyTick` non-negative integer, `partsStatus` bounded |

## Findings touched

- **CC7-05 (Low)** — prompt's 5-day-at-condition-<20 rule and `schedule_maintenance` recovery are not what the engine does.

## Runtime

Not probed.

