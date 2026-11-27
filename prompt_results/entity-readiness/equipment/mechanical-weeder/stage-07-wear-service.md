# Stage 7 — Wear, service and breakdown

**Gate result: Partially functional** (source-verified). Wear, hazard and the breakdown pause/alert are live; the 500 km service leg and automatic due-service execution are not.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `applyMachineWear` computes `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` and persists hours/condition | `engine/machinery.ts#applyMachineWear` (175-198): `baseWear = hours × wearFactor × 0.1`, `wearPoints = min(5, baseWear × weatherMultiplier)`, condition decremented, `engineHours` incremented, and `withRecomputedResale` recomputes resale. Called from `machinery-system.ts:232, 249` and `scheduler/index.ts:1597-1600`. | SV |
| Service due at 100 engine-hours or 500 km, countdown truthful | `MACHINE_SERVICE_INTERVAL_HOURS = 100` (`machinery.ts:151`), `machineHoursUntilService` (`#machineHoursUntilService`, 155-163) returns `max(0, 100 − (engineHours − lastServiceEngineHours))` and is published by `get_machinery_status` (`tools/registry/machinery.ts:245-246`). `MACHINE_SERVICE_DISTANCE_KM = 500` (`machinery.ts:338`) has **no live caller**; `machineServiceOverdue` (`#machineServiceOverdue`, 405-408) checks hours only; `applyMachineOdometer` is `realism_v1`-only (`machinery-system.ts:973-988`) → MW-25-10. | SV |
| `runScheduledMaintenance` debits 2% of value + 12000¢ | `engine/machinery-system.ts#runScheduledMaintenance` (1139-1235) runs only for `maintenanceScheduled === true`; cost = `max(repairQuoteCents(fullConditionValueCents, appliedGain, false), machineMaintenanceCostCents(machine))`, where `machineMaintenanceCostCents` = `round(value × 0.02) + 12000` (`machinery.ts#machineMaintenanceCostCents`, 165-172). It posts `repairs` debit / `cash` credit and restores condition to 100, clears `lastServiceEngineHours`, `outOfService` and the schedule flag (`1190-1232`). There is **no** automatic call when hours reach 100 (`machinery-system.ts:301-303` only runs when a tool set the flag) → MW-25-10. | SV |
| `breakdownHazard` formula and live tick with alert | `breakdownHazard = min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))` (`machinery.ts#breakdownHazard`, 201-211). In the fuel/calibration regime the tick adds neglect uplift and cold risk and caps at 0.6 (`machinery-system.ts:204-217`), rolls with `rollBreakdown` (`machinery.ts#rollBreakdown`, 224-241), sets `outOfService`, `readyTick`, `partsStatus` and pauses the order with reason `machine breakdown` (`machinery-system.ts:219-290`). `observe-alerts.ts` publishes recovery alerts naming `repair_machine` and `activate_work_order`. | SV |
| Service/deferred-upkeep uplift | `machineryNeglectUpliftPct` (`machinery.ts#machineryNeglectUpliftPct`, 416-426) and `machineryNeglectUpliftWithLedger` (`#machineryNeglectUpliftWithLedger`, 1332-1356) are called at `machinery-system.ts:205-214` only for machines in the fuel/calibration regime. | SV |

## Full trace

| Hop | Implementation |
|---|---|
| Public tool / action / schema | `schedule_maintenance` (action `schedule_maintenance`, phase `E`, keys `machineId`/`machine_id`); `get_machinery_status` (hours until service, out-of-service, ready tick); `repair_machine` (stage 8). |
| Registration / availability predicate | `schedule_maintenance` registered once (`tools/registry/machinery.ts:637-678`); rejects `MAINTENANCE_ALREADY_SCHEDULED`; no due-hour predicate. |
| Handler | `schedule_maintenance.invoke` sets `maintenanceScheduled: true` and reports `machineMaintenanceCostCents`; it does **not** check whether service is actually due. |
| Engine mutation | `applyMachineWear` on each progressed tick; `runScheduledMaintenance` at Night; `repairMachine` on breakdown recovery path (`completeReadyRepairs`, `machinery-system.ts:493-533` returns units to service without charging again). |
| Scheduler / Night caller | `createMachinerySystem.run` calls `runScheduledMaintenance` at Night (`machinery-system.ts:301-303`), `applyMachineLayUp`/`applyMachineColdExposure` later (`305-309`); scheduler pauses broken machines (`scheduler/index.ts:567-585`). |
| Persisted state / invariants | `engineHours`, `lastServiceEngineHours`, `condition`, `resaleValueCents`, `fullConditionValueCents`, `outOfService`, `readyTick`, `maintenanceScheduled`, `mudWorkHours`, `weatherWearDeltaPct`; invariants check non-negative machine values and unique ids. |
| Observation / alert | `hoursUntilService`/`dueInHours`, `grounded`, `outOfService`, `mudWorkHours`, `weatherWearDeltaPct` (`machinery.ts:239-300`); breakdown pause alerts with enabling tools. |
| Ledger / NAV settlement | Wear costs posted per order (`scheduler/index.ts#postWorkOrderCosts`, 1577-1585); service posts a separate `repairs`/`cash` pair; condition changes flow to resale and NAV. |
| Source symbols | `machinery.ts#applyMachineWear`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#breakdownHazard`, `#rollBreakdown`, `#machineMaintenanceCostCents`, `#MACHINE_SERVICE_DISTANCE_KM`; `machinery-system.ts#createMachinerySystem`, `#runScheduledMaintenance`, `#completeReadyRepairs`. |

## Gate assessment

- **Exposed / Reachable** — pass for the schedule/status tools.
- **Executed** — partial: wear/hazard run on live ticks; service only runs after an explicit tool call, not when due (MW-25-10).
- **Effective** — partial: the 500 km half of the documented service interval has no writer/reader; odometer is realism-only.
- **Observable and recoverable** — pass: hours-until-service and breakdown pause/recovery alerts are published.
- **Settled and durable** — pass in source: hours/condition survive ticks.
- **Repeatable and economical** — not established without a season run.

**Evidence class: source-verified.**
