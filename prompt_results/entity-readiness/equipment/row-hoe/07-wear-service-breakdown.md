# 7. Wear, service and breakdown

## Scope anchor

`applyMachineWear` computes `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)`
per period and persists hours/condition. Service is due at 100 engine-hours or
500 km with `machineHoursUntilService` counting down. `runScheduledMaintenance`
debits the condition-gain quote (floored at recoded NAV); `breakdownHazard = min(0.25,
0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))` capped at 0.6 rolls on a
live tick with a disclosed alert.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Wear formula | `engine/machinery.ts#applyMachineWear` (line 252) | `baseWear = hours × wearFactor × 0.1`; `wearPoints = min(5, baseWear × weatherMultiplier × (1 + overload))`; condition drops, `engineHours += hours` (null → hours), resale recomputed via `withRecomputedResale`; mud hours/delta stamped. | source-verified |
| Service countdown | `machinery.ts#machineHoursUntilService` (227), `MACHINE_SERVICE_INTERVAL_HOURS` = 100 | `max(0, 100 − (engineHours − lastServiceEngineHours))`. | source-verified |
| Distance service | `MACHINE_SERVICE_DISTANCE_KM` = 500; `machinery.ts#accumulateMachineOdometerKm`; `machineServiceOverdue` (792) | Implement field distance also accrues (`applyMachineOdometer` on every phase, every ruleset); overdue if hours ≤ 0 or `odometerKm ≥ 500`. | source-verified |
| Night service debit | `machinery-system.ts#runScheduledMaintenance` (line 2829) | For `maintenanceScheduled === true` or overdue (not out of service): `costCents = machineMaintenanceCostCents(machine)` (dealer quote floored at the NAV uplift `withRecomputedResale(machine, 100) − resaleValueCents`), refuses/defers when cash is short (`MAINTENANCE_DEFERRED`); posts `repairs` debit / `cash` credit; restores full condition, stamps `lastServiceEngineHours = engineHours`, resets `odometerKm = 0`; posts `MAINTENANCE_COMPLETED`. | source-verified |
| Service alert | `SERVICE_DUE` notice in `runScheduledMaintenance`; `get_machinery_status` `hoursUntilService`/`dueInKm` | `SERVICE_DUE` names the 100 h / 500 km interval and `schedule_maintenance`; status publishes the countdown. | source-verified |
| Breakdown hazard | `machinery.ts#breakdownHazard` (288), `#machineBreakdownProbability` (304) | `min(0.25, 0.01 + 0.15 × (100−c)/100 × min(1, hours/10))`; `machineBreakdownProbability` adds neglect uplift (capped 0.6) and cold risk (capped 0.6). | source-verified |
| Live tick call | `createMachinerySystem` (line 424-440) | Roll runs for every machine that worked the tick (`operatingOrder.lastProgressHours > 0`), `rollBreakdown` seeded; a break sets `outOfService: true`, `readyTick`, `workshopJobId`, repair quote, spill record; pauses the bound order. | source-verified |
| Breakdown observation | `get_machinery_status` `outOfService`, `readyTick`, `partsStatus`; `NOTICE-*-BREAKDOWN` | The break and `readyTick` are published; `repair_machine` is the enabling path. | source-verified |

## End-to-end trace

Scheduler advances hours → Night `createMachinerySystem` computes `wearFactor`
(freezing ? 4 : 0.5) → `applyMachineWear` for the tractor and the hoe (the hoe's
own condition factors into field rate) → `breakdownHazard` →
`machineBreakdownProbability` → `rollBreakdown` → break sets `outOfService` and
pauses order → `runScheduledMaintenance` services overdue units and posts the
floored quote.

## Verdict

**Fully functional (source-verified)** for wear, service and breakdown.

## Related findings

- F-01/F-02 affect operator/attach gating but not the wear math; no defect here.

