# 6. Wear, service and breakdown

## Scope

100 engine-hour / 500 km service interval, `machineMaintenanceCostCents`, `breakdownHazard` and the 0.6 cap, and breakdown consequences (`outOfService`, readiness, paused work orders, `schedule_maintenance` recovery).

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| Service trigger = 100 engine-hours or 500 km | `machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS=100` (224), `#MACHINE_SERVICE_DISTANCE_KM=500` (652), `#machineHoursUntilService` (227), `#machineServiceOverdue` (792) | source-verified | Pass |
| Maintenance price = condition-gain repair quote floored at NAV restored | `machinery.ts#machineMaintenanceCostCents` (240) = max(`dealerRepairQuoteCents(machine, 100−condition)`, NAV gain) | source-verified | Pass |
| `breakdownHazard = min(.25, .01 + .15×((100−condition)/100)×min(1,hours/10))` | `machinery.ts#breakdownHazard` (288) | source-verified | Pass |
| Total breakdown probability capped at 0.6 | `machinery.ts#machineBreakdownProbability` (304); `machinery-system.ts` passes `neglectUplift` and `coldRisk` | source-verified | Pass |
| Breakdown sets `outOfService` with readiness | `machinery-system.ts` `rollBreakdown` branch: `outOfService: true`, `readyTick: readyTickAfterDays(clock.ticks, repairQuote.days)`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId` | source-verified | Pass (see note on the prompt's "5 if condition <20" wording) |
| Breakdown pauses bound work orders | `machinery-system.ts` `broken` set → `pauseWorkOrder(order, 'operator', 'machine breakdown', ...)`; observation names `repair_machine` + `activate_work_order` | source-verified | Pass |
| `schedule_maintenance` is the actionable recovery | `tools/registry/machinery.ts#schedule_maintenance` (line 1733, phase E); returns `SERVICE_NOT_DUE` if not due; Night pass `runScheduledMaintenance` runs it | source-verified | Pass |
| Night service resets hour and odometer clocks | `runScheduledMaintenance` sets `lastServiceEngineHours = engineHours`, `odometerKm = 0`, `maintenanceScheduled = false`, restores condition to 100 | source-verified | Pass |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `schedule_maintenance` (order 47, phase `E`): generated schema reading `machineId`/`machine_id`; `get_machinery_status` (order 43, `*`) for `hoursUntilService`, `dueInKm`, `maintenanceScheduled`, `outOfService`, `readyTick`, `partsStatus`. |
| Registration / availability | `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts`); `schedule_maintenance` is phase `E` only; `availableToolsForState` phase filter. |
| Handler | `schedule_maintenance` finds the machine, returns `UNKNOWN_MACHINE`/`MAINTENANCE_ALREADY_SCHEDULED`/`SERVICE_NOT_DUE`, stamps `maintenanceScheduled: true` and returns the quote `machineMaintenanceCostCents`. |
| Engine mutation | Every-phase `createMachinerySystem`: wear/hours; breakdown roll with `breakdownHazard` × PPE, plus neglect/cold uplift capped at 0.6; on breakdown sets `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`; Night `runScheduledMaintenance` restores condition and resets service clocks and posts the maintenance debit. |
| Scheduler / Night caller | `createMachinerySystem` (every tick, `tick.phase === 'night'` for `runScheduledMaintenance`); scheduler `machineCapabilityVerdict` returns `DUE_SERVICE` with `schedule_maintenance` when overdue and refuses binding. |
| Persisted state & invariants | `machine.outOfService`, `readyTick`, `repairTimeDays`, `maintenanceScheduled`, `lastServiceEngineHours`, `odometerKm`, `condition`, `engineHours`; invariants bound `lastServiceEngineHours <= engineHours`, condition 0..100, money non-negative. |
| Observation / alert | `SERVICE_DUE` (maps to `schedule_maintenance`), `MACHINE_GROUNDED` (maps to `repair_machine`), `MAINTENANCE_DEFERRED`, `MAINTENANCE_COMPLETED`; `get_machinery_status` `dueInHours`/`dueInKm`; paused-order alert for `machine breakdown` names `repair_machine`. |
| Ledger / NAV settlement | Scheduled service debits `repairs` / credits `cash` exactly once (Night, no once-key needed because `maintenanceScheduled` is cleared and the overdue condition is resolved in the same pass). Condition restored to 100 recomputes `resaleValueCents`; `machineMaintenanceCostCents` is floored at the NAV gain so service cannot mint NAV. Breakdown's `repair_machine` path prices the eventual repair through `machineRepairQuote`. |
| Exact source symbol(s) | `engine/machinery.ts#machineHoursUntilService`, `#machineServiceOverdue`, `#machineMaintenanceCostCents`, `#breakdownHazard`, `#machineBreakdownProbability`, `#rollBreakdown`, `#repairDowntimeDays`, `#machineRepairQuote`, `#readyTickAfterDays`; `engine/machinery-system.ts#createMachinerySystem`, `#runScheduledMaintenance`; `tools/registry/machinery.ts#schedule_maintenance`. |

## Notes

- The prompt's "readiness in 2 days (5 if condition <20)" has no direct code counterpart: the breakdown path uses `machineRepairQuote({ conditionGain: 20 })`, so `repairDowntimeDays` base is 2 days (`conditionGain <= 20`) plus the parts delay (0 in stock, 5 at peak, 2 otherwise) → 2 / 4 / 7 days; the 4-day base applies only when a caller repairs more than 20 points. This is a documentation drift, not a functional failure.
- `machineryNeglectUpliftPct` adds overdue-service breakdown risk (0.02 flat plus a bounded point uplift), and cold-start risk is added to the same probability, clamped to 0.6.
- `grounded` (condition < 40) pauses the order at the next tick without waiting for a breakdown; the same tick stops wear and engine hours.

## Stage status

**Fully functional** (source-verified): the service, breakdown, grounding and recovery loop is wired across scheduler and Night. No runtime probe.
