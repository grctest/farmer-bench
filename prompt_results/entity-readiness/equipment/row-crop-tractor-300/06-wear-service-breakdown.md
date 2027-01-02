# 6. Wear, service and breakdown

## Scope

Verify the 100 h / 500 km service clock, the condition-gain maintenance quote floored at NAV restored, the breakdown hazard formula and 0.6 cap, the `outOfService`/`readyTick` downtime, the paused work order and `schedule_maintenance`.

## Evidence matrix

| Gate | Tool / action | Engine symbol | Predicate / branch | Persisted state | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|
| 100 h / 500 km service clock | `schedule_maintenance`, dispatch | `machineHoursUntilService`, `machineServiceOverdue`, `MACHINE_SERVICE_INTERVAL_HOURS` 100, `MACHINE_SERVICE_DISTANCE_KM` 500 | overdue when remaining hours <= 0 or odometer >= 500; `DUE_SERVICE` refuses binding with `enablingTool: schedule_maintenance` | `lastServiceEngineHours`, `odometerKm` | `SERVICE_DUE` notice each day; status `hoursUntilService`, `dueInKm` | — | `source-verified` |
| Maintenance quote | `schedule_maintenance` (generated schema: `machineId`, phase `E`) | `machineMaintenanceCostCents` | `dealerRepairQuoteCents(machine, 100-condition, false)` floored at `withRecomputedResale(machine,100).resaleValueCents - resaleValueCents` | `maintenanceScheduled: true` | `costCents` in result | Night `runScheduledMaintenance` debits `repairs`/credits `cash` once; `MAINTENANCE_DEFERRED` if cash short; resets hours and odometer | `source-verified` |
| Breakdown hazard | dispatch | `breakdownHazard`, `machineBreakdownProbability`, `rollBreakdown` | `min(0.25, 0.01 + 0.15 x ((100-condition)/100) x min(1, hours/10))`; neglect/cold uplifts capped at 0.6 | `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus` | `MACHINE_BREAKDOWN` notice -> `repair_machine` | breakdown repair quote recorded; repair debits `repairs`/cash | `source-verified` |
| Downtime readiness | breakdown branch | `machineRepairQuote` (`conditionGain: 20`, `breakdown: true`, forwards `breakdownCondition: machine.condition`) -> `repairDowntimeDays` | breakdown base **5 when condition < 20**, else 2 + parts delay 0/2/5 - 1 express - 1 yard, floored at 1; non-breakdown base 2 for gain <= 20 (4 otherwise) | `readyTick = tick + days x 4` | status `readyTick`, `repairTimeDays` | single quote, no double cash | `source-verified` + `runtime-probed` (F-01 fixed) |
| Pause bound orders | dispatch | `machinery-system.ts` breakdown branch | machine-bound active/reserved orders pause; resume via `repairResumeWorkOrderIds` on completion | paused work order status | enabling tool `repair_machine` | — | `source-verified` |
| Night service caller | Night tick | `runScheduledMaintenance` (exported, `machinery-system.ts`) | invoked in `createMachinerySystem` night pass | persists condition 100, lastServiceEngineHours, odometer 0 | `MAINTENANCE_COMPLETED` | `repairs`/`cash` | `source-verified` + `runtime-probed` (F-03 fixed) |

## Finding F-01 (Medium) — fixed

`repairDowntimeDays` now accepts a `breakdownCondition` input: a breakdown at condition < 20 uses a 5-day base, otherwise 2 days, then adds the parts delay and applies express/yard adjustments (floored at 1). `machineRepairQuote` forwards `machine.condition` when `breakdown: true`. Verified by `tests/unit/entity-readiness/equipment-row-crop-tractor-300-impl.test.ts` (condition 10 -> 5 days, condition 80 -> 2 days).

## Stage verdict

**Fully functional (source-verified, runtime-probed)** — service clock, maintenance quote, breakdown hazard cap, low-condition downtime, out-of-service and pause/recovery are live.
