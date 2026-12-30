# 6. Wear, service and breakdown

## Scope

Verify the 100 h / 500 km service clock, the condition-gain maintenance quote floored at NAV restored, the breakdown hazard formula and 0.6 cap, the `outOfService`/`readyTick` downtime, the paused work order and `schedule_maintenance`.

## Evidence matrix

| Gate | Tool / action | Engine symbol | Predicate / branch | Persisted state | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|
| 100 h / 500 km service clock | `schedule_maintenance`, dispatch | `machineHoursUntilService`, `machineServiceOverdue`, `MACHINE_SERVICE_INTERVAL_HOURS` 100, `MACHINE_SERVICE_DISTANCE_KM` 500 | overdue when remaining hours <= 0 or odometer >= 500; `DUE_SERVICE` refuses binding with `enablingTool: schedule_maintenance` | `lastServiceEngineHours`, `odometerKm` | `SERVICE_DUE` notice each day; status `hoursUntilService`, `dueInKm` | — | `source-verified` |
| Maintenance quote | `schedule_maintenance` (generated schema: `machineId`, phase `E`) | `machineMaintenanceCostCents` | `dealerRepairQuoteCents(machine, 100-condition, false)` floored at `withRecomputedResale(machine,100).resaleValueCents - resaleValueCents` | `maintenanceScheduled: true` | `costCents` in result | Night `runScheduledMaintenance` debits `repairs`/credits `cash` once; `MAINTENANCE_DEFERRED` if cash short; resets hours and odometer | `source-verified` |
| Breakdown hazard | dispatch | `breakdownHazard`, `machineBreakdownProbability`, `rollBreakdown` | `min(0.25, 0.01 + 0.15 x ((100-condition)/100) x min(1, hours/10))`; neglect/cold uplifts capped at 0.6 | `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus` | `MACHINE_BREAKDOWN` notice -> `repair_machine` | breakdown repair quote recorded; repair debits `repairs`/cash | `source-verified` |
| Downtime readiness | breakdown branch | `machineRepairQuote` (`conditionGain: 20`) -> `repairDowntimeDays` | base 2 for gain <= 20 (4 otherwise) + parts delay 0/2/5 - 1 express - 1 yard, floored at 1 | `readyTick = tick + days x 4` | status `readyTick`, `repairTimeDays` | single quote, no double cash | `source-verified`; **F-01** (no `condition < 20 -> 5 days` branch) |
| Pause bound orders | dispatch | `machinery-system.ts` breakdown branch | machine-bound active/reserved orders pause; resume via `repairResumeWorkOrderIds` on completion | paused work order status | enabling tool `repair_machine` | — | `source-verified` |
| Night service caller | Night tick | `runScheduledMaintenance` (module-private, `machinery-system.ts:2829`) | invoked in `createMachinerySystem` night pass | persists condition 100, lastServiceEngineHours, odometer 0 | `MAINTENANCE_COMPLETED` | `repairs`/`cash` | `source-verified` (F-03) |

## Finding F-01 (Medium)

The prompt states a breakdown should set readiness in 2 days, or 5 days when condition < 20. Current `repairDowntimeDays` uses the catch-up **condition gain** (not current condition), and a breakdown always passes gain 20, so readiness is always `2 + partsDelay` (0/2/5). No `condition < 20` branch exists anywhere in `src/farmbench` (verified by search). This is a partial mechanic relative to the stated intent.

## Stage verdict

**Partially functional (source-verified)** — service clock, maintenance quote, breakdown hazard cap, out-of-service and pause/recovery are live; the low-condition downtime rule is absent.
