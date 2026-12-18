# Stage 6 — Wear, service and breakdown

**Stage verdict: Fully functional** (source-verified).

## Evidence matrix

| Material claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| `applyMachineWear` = `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1+overload))`; persists hours and condition | `engine/machinery.ts#applyMachineWear` (265–295), `#weatherWearMultiplier` (179–202) | source-verified | Confirmed |
| Service due at 100 engine-hours or 500 km; `machineHoursUntilService` counts down truthfully | `machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS=100` (237), `#machineHoursUntilService` (240–247), `#MACHINE_SERVICE_DISTANCE_KM=500` (657), `#machineServiceOverdue` (747–755) | source-verified | Confirmed; odometer runs unconditionally on every phase/level (`machinery-system.ts:669–671`, F-EQ-02 resolved) |
| `runScheduledMaintenance` debits the condition-gain repair quote floored at NAV | `machinery.ts#machineMaintenanceCostCents` (253–262), `machinery-system.ts#runScheduledMaintenance` (2680–2802, cost at 2723) | source-verified | Confirmed; `MAINTENANCE_DEFERRED` on insufficient cash, `MAINTENANCE_COMPLETED` on post |
| `breakdownHazard = min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))` | `machinery.ts#breakdownHazard` (301–311) | source-verified | Confirmed exactly |
| Breakdown evaluated on a live tick, capped at 0.6, with a disclosed alert | `machinery.ts#machineBreakdownProbability` (317–335); `machinery-system.ts:423–437, 484–509, 563–569` (`pausedReason: machine breakdown`, notices) | source-verified | Confirmed; neglect and cold-start uplifts layered, cap 0.6 |
| Condition writes recompute resale from a stable full-condition basis | `machinery.ts#withRecomputedResale` (561–574), `#assetFullConditionValueCents` (492–498) | source-verified | Confirmed; no compounding from a damaged basis |

## Complete end-to-end trace

- **Public tools / actions / schemas.** `schedule_maintenance` (machinery registry order 47, phase `E`), `repair_machine`/`manage_shop` (stage 7), `get_machinery_status` (condition, hours, km, service countdown), `resume_work_order` (scheduler order 45).
- **Registration / availability.** `schedule_maintenance.invoke` stamps `maintenanceScheduled`; the Night pass collects explicit bookings plus crossed 100 h/500 km intervals (`machinery-system.ts:2686–2692`).
- **Handler.** At each tick with `lastProgressHours > 0`, `createMachinerySystem` computes weather context, cold risk, `wearFactor`, rolls `rollBreakdown` with `machineBreakdownProbability`, then either wears the machine or marks `outOfService`/`readyTick`. A break pauses the bound order as `paused_operator` with reason `machine breakdown`.
- **Engine mutation.** `condition`, `engineHours`, `resaleValueCents`, `mudWorkHours`, `weatherWearDeltaPct`, `coldStartRiskPct`, `appliedWearMultiplier`, `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `odometerKm`.
- **Scheduler/Night caller.** `createMachinerySystem.run` on every phase; `runScheduledMaintenance`, `applyMachineLayUp`, `applyMachineColdExposure` only at `clock.phase === 'night'` (672–683).
- **Persisted state / invariants.** Machine seam fields above; work-order `pausedReason`/`status`; notices once-keyed. Invariants check finite/bounded values and work-order machine references.
- **Observation/alert.** `SERVICE_DUE` names `schedule_maintenance`; `MACHINE_GROUNDED` names `repair_machine`/`schedule_maintenance`; `tools.md#Observations` publishes a `paused_operator` breakdown alert naming both `repair_machine` and `activate_work_order`.
- **Ledger/NAV settlement.** Service posts debit `repairs` / credit `cash` for `machineMaintenanceCostCents`; NAV recomputed via `withRecomputedResale`, so a service cannot mint book value (quote floored at NAV gain).
- **Exact symbols.** `machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineHoursUntilService`, `#machineMaintenanceCostCents`, `#withRecomputedResale`; `machinery-system.ts#createMachinerySystem`, `#runScheduledMaintenance`, `#applyMachineOdometer`.

## Best/worst

- **Best:** service booked before 100 h / 500 km, full condition, in-season wearFactor 0.5 → minimal condition loss, breakdown base hazard near 0.01.
- **Worst:** 58-condition used planter at 2000 h, cold-season wearFactor 4, overdue service → hazard approaches the 0.25 standalone / 0.6 layered cap, breakdown sets `outOfService` and pauses the order with a named recovery tool.

## Resolved since prior audit

- **F-EQ-02 (odometer only in realism ruleset)** — **resolved**: `applyMachineOdometer` runs unconditionally on every phase in every ruleset (`machinery-system.ts:669–671`).

Back to [index](README.md).
