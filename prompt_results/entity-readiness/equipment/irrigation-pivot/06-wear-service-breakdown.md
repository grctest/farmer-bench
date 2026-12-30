# 06 — Wear, service and breakdown

## Scope

Service interval (100 engine-hours or 500 km), maintenance cost, breakdown hazard capped at 0.6, breakdown consequence (outOfService + readyTick, paused orders) and the actionable recovery.

## Evidence matrix

| Trace element | Exact source | Evidence |
|---|---|---|
| Service interval | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS = 100`; `machineHoursUntilService` = `max(0, 100 − (engineHours − lastServiceEngineHours))`; `MACHINE_SERVICE_DISTANCE_KM = 500`; `machineServiceOverdue` = hours ≤ 0 **or** `odometerKm >= 500` | source-verified |
| Maintenance cost | `machineMaintenanceCostCents` = `max(dealerRepairQuoteCents(machine, 100 − condition), navGain)` (floored at the restored NAV) | source-verified |
| Breakdown hazard | `breakdownHazard(machine, hours) = min(0.25, 0.01 + 0.15 * ((100 − condition)/100) * min(1, hours/10))` | source-verified |
| Hazard cap | `machineBreakdownProbability(base, {inRegime, neglectUplift, coldRisk})`: adds neglect uplift (in regime) and cold risk, each clamped at `0.6` | source-verified |
| Neglect uplift | `machineryNeglectUpliftWithLedger`: ledger machinery debt points via `neglectUpliftPct` + 0.02 flat when overdue | source-verified |
| Breakdown consequence | `createMachinerySystem` (`src/farmbench/engine/machinery-system.ts`): on `rollBreakdown`, sets `outOfService: true`, `readyTick: readyTickAfterDays(ticks, repairQuote.days)`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`; pauses active/reserved orders with `pauseWorkOrder('machine breakdown')` | source-verified |
| Downtime days | `repairDowntimeDays({conditionGain: 20, express:false, partsInStock, peakSeason, vendor:'dealer'})`: base `2` (gain ≤20) + parts delay `0/2/5`; no condition<20 branch exists | source-verified |
| Return to service | `completeReadyRepairs` (`machinery-system.ts`) clears `outOfService`/`readyTick` when elapsed and resumes `repairResumeWorkOrderIds`; **no ledger debit and no condition repair** on this path | source-verified |
| Recovery tool | `repair_machine` (paid, optional) restores condition; `schedule_maintenance` is `phase: 'E'` only and refuses `SERVICE_NOT_DUE` when not overdue | source-verified |
| Service Night pass | `runScheduledMaintenance`: schedules overdue/`maintenanceScheduled` machines; posts `repairs`/`cash` `machineMaintenanceCostCents`; calls `repairMachine(machine, 100 − condition, 0)`; resets `lastServiceEngineHours` and `odometerKm`; refuses partially if cash short (`MAINTENANCE_DEFERRED`) | source-verified |
| Service observability | `SERVICE_DUE` notice cites `schedule_maintenance`; `MAINTENANCE_COMPLETED` / `MAINTENANCE_DEFERRED` notices; status publishes `hoursUntilService`, `kmUntilService`, `overdue` | source-verified |
| Odometer accrual | `applyMachineOdometer` called every phase; `accumulateMachineOdometerKm` adds `hours * 10` for every worked machine (including a stationary pivot) | source-verified |
| Invariants | `assertStateInvariants` validates machine structure and installed seam; no invariant breaks on breakdown state | source-verified |

## Gate results

| Gate | Result |
|---|---|
| Exposed | Pass — `schedule_maintenance`, `repair_machine`, `get_machinery_status` |
| Reachable | Pass — service is reachable once 100 h or 500 km is reached |
| Executed | Pass — Night service posts the exact priced quote; breakdown pauses orders |
| Effective | Partially — a breakdown sets `outOfService` + `readyTick` and pauses orders, **but** the machine returns to service after the downtime with no repair charge and no condition restoration; and the 500 km odometer fires at 50 field hours (F-03) |
| Observable / recoverable | Partial — `SERVICE_DUE`/`MAINTENANCE_COMPLETED`/`MAINTENANCE_DEFERRED` name `schedule_maintenance`, but a broken unit cannot use `schedule_maintenance` (`SERVICE_NOT_DUE` at low hours); the real recovery is `repair_machine` or waiting out `readyTick` |
| Settled / durable | Pass for maintenance (one ledger debit); breakdown itself has no cash settlement |
| Repeatable | Pass — multiple service cycles; odometer resets at service |

## Findings in this stage

- **F-03 (Medium)** — 10 km/h odometer accrual makes the 500 km threshold hit at 50 field hours, halving the 100 h cadence for a stationary pivot. See [findings-and-fixes.md](findings-and-fixes.md).
- **F-08 (Medium)** — the breakdown path charges no repair bill and returns the machine to service on `readyTick` at reduced condition; downtime is keyed to a 20-point repair gain (2 days + parts), not to `condition < 20` (5 days); and `schedule_maintenance` is not its actionable recovery (`SERVICE_NOT_DUE`). The prompt's description does not match the implementation. See [findings-and-fixes.md](findings-and-fixes.md).

## Stage outcome

**Partially functional** — wear/service/breakdown are live and bounded, but breakdown economics and the documented recovery differ from intent.

**Evidence class:** source-verified. **Runtime:** not probed.
