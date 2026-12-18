# Stage 7 — Wear, service and breakdown

**Stage verdict: Fully functional.** Evidence: **source-verified**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `schedule_maintenance`, `repair_machine`, `get_machinery_status` registered once |
| Reachable | PASS | `schedule_maintenance` refuses early with `SERVICE_NOT_DUE`; `DUE_SERVICE` on binding |
| Executed | PASS | night pass computes wear/hazard and runs `runScheduledMaintenance` |
| Effective | PASS | condition/hours/NAV move; breakdown sets `outOfService` + `readyTick` |
| Observable and recoverable | PASS | `SERVICE_DUE`, `MAINTENANCE_DEFERRED`, `coldStartRiskPct`; `schedule_maintenance`/`repair_machine` enabling tools |
| Settled and durable | PASS | balanced service posting; post-call invariants |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Public tool/action + schema:** `schedule_maintenance { machineId }` (phase `E`), `get_machinery_status` (hours/dueInKm/odometer). `repair_machine` at stage 8.
- **Registration/availability:** `tools/registry/machinery.ts#machineryToolEntries`; `availableToolsForState`.
- **Handler:** `schedule_maintenance` reads `machineHoursUntilService`, `odometerKm`, `machineServiceOverdue`, sets `maintenanceScheduled`, returns `machineMaintenanceCostCents` quote; refuses `SERVICE_NOT_DUE` with published interval constants.
- **Effective math (symbols):** `applyMachineWear` = `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1+overload))`; `breakdownHazard = min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))`; `machineBreakdownProbability` caps the neglect/cold uplift at `0.6`; `machineHoursUntilService = max(0, 100 − (engineHours − lastServiceEngineHours))`; `MACHINE_SERVICE_DISTANCE_KM = 500`.
- **Scheduler/Night caller:** `machinery-system.ts` computes `probability`, `rollBreakdown`, sets `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`; `runScheduledMaintenance` charges `machineMaintenanceCostCents` (repair quote floored at NAV gain), restores condition via `repairMachine`, resets `lastServiceEngineHours`/`odometerKm`.
- **Persisted state/invariants:** `condition`, `engineHours`, `odometerKm`, `readyTick`, `maintenanceScheduled`; post-call invariants.
- **Observation/alert:** `get_machinery_status#hoursUntilService`, `#odometerKm`, `#dueInKm`, `#maintenanceScheduled`; `SERVICE_DUE` notice names `schedule_maintenance`.
- **Ledger/NAV:** `repairs` debit/`cash` credit for scheduled service; condition gain recomputes resale via `withRecomputedResale`.
- **Symbols:** `engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#machineMaintenanceCostCents`; `engine/machinery-system.ts#runScheduledMaintenance`, `#applyMachineOdometer`.

## Entity-specific checks

- Service falls due at 100 engine-hours or 500 km; `applyMachineOdometer` runs unconditionally on every night tick in every ruleset, so the tractor-drawn implement's field distance keeps the 500 km seam truthful (F-EQ-02 resolved).
- Breakdown evaluates on a live tick with a disclosed alert; bound orders pause (`machine breakdown`) and resume after repair (`repairResumeWorkOrderIds`).
- Stone-ingestion damage books a repair posting and a condition loss via `withRecomputedResale`, raising hazard (stage 10).

## Resolved since prior audit

F-EQ-02 (odometer live only in realism) is resolved in current source.

## Findings

No stage-specific finding. Back to the [index](README.md).
