# 6. Wear, service and breakdown

## Scope

`machineHoursUntilService` at 100 engine-hours or 500 km; `machineMaintenanceCostCents` at the condition-gain repair quote floored at the NAV it restores; `breakdownHazard = min(.25, .01 + .15 × ((100 − condition)/100) × min(1, hours/10))` capped at .6 under neglect or cold; breakdown sets `outOfService` with readiness in 2 days (5 if condition < 20?) and pauses bound spray work with `schedule_maintenance` as the actionable recovery.

## Evidence matrix

| Trace element | Value (source-verified on 2026-12-29) |
|---|---|
| Service interval (hours) | `MACHINE_SERVICE_INTERVAL_HOURS = 100`; `machineHoursUntilService` = `max(0, 100 − (engineHours − lastServiceEngineHours))` |
| Service interval (km) | `MACHINE_SERVICE_DISTANCE_KM = 500`; `machineServiceOverdue` true when hours ≤ 0 or `odometerKm ≥ 500`; odometer accumulated by `applyMachineOdometer` every tick (unconditional) |
| Overdue gate | `machineCapabilityVerdict` returns `DUE_SERVICE` with `enablingTool: schedule_maintenance`; over-service also lifts breakdown via `machineryNeglectUpliftPct` |
| Maintenance cost | `machineMaintenanceCostCents` = `max(dealerRepairQuoteCents(machine, 100 − condition, false), NAV uplift from withRecomputedResale(machine, 100) − resaleValueCents)` |
| Service night pass | `runScheduledMaintenance` (`machinery-system.ts`) runs at Night for `maintenanceScheduled === true` or `machineServiceOverdue(machine)`; posts `repairs` debit / `cash` credit, restores condition via `repairMachine`, resets `lastServiceEngineHours` and `odometerKm`, sets `machine.outOfService` iff an in-flight repair exists; insufficient cash defers with `MAINTENANCE_DEFERRED` |
| Breakdown hazard | `breakdownHazard`: `hours === 0 → 0`, else `min(0.25, 0.01 + 0.15 × ((100 − condition)/100) × min(1, hours/10))` |
| Hazard cap | `machineBreakdownProbability(base, {inRegime, neglectUplift, coldRisk})` adds neglect only in regime and clamps to 0.6; cold risk added and clamped to 0.6 |
| Night breakdown | `createMachinerySystem` rolls `rollBreakdown(...)`; on break: `outOfService: true`, `readyTick = readyTickAfterDays(clock.ticks, repairQuote.days)`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, and a seeded spill; the bound order is paused via `pauseWorkOrder` |
| Recovery | `schedule_maintenance` and `repair_machine`; `completeReadyRepairs` returns the unit and resumes `repairResumeWorkOrderIds` (paused operator-held orders); the paused-order alert names `repair_machine` + `activate_work_order` |
| Readiness days | `repairDowntimeDays`: base 2 if `conditionGain ≤ 20` else 4, plus `repairPartsDelayDays` (0 in stock / 5 peak / 2), minus express/yard, floored at 1. Note: the "5 days if condition < 20" wording in the prompt is not literally coded; the live 2-vs-4 base is keyed on `conditionGain`, and parts delay adds up to 5 days in peak season |
| Observation | `get_machinery_status` exposes `outOfService`, `hoursUntilService`, `odometerKm`, `dueInKm`, `maintenanceScheduled`, `readyTick`, `partsStatus`, `repairTimeDays`, `workshopJobId`; `get_work_orders` surfaces paused orders |
| Invariants | `invariants-extra.ts` validates `outOfService`/`maintenanceScheduled` booleans, `lastServiceEngineHours` bounds, non-negative condition |

## Gate verdicts

- **Exposed**: yes — `schedule_maintenance`, `repair_machine`, `get_machinery_status` present.
- **Reachable**: yes.
- **Executed**: yes — Night pass executes breakdown roll, service and spill.
- **Effective**: yes — `outOfService`/`readyTick` persisted, order paused, ledger posts service.
- **Observable/recoverable**: yes — `DUE_SERVICE`, `MACHINE_BREAKDOWN`, `MAINTENANCE_COMPLETED/DEFERRED`, `MACHINE_GROUNDED` notices; recovery tools named.
- **Settled/durable**: yes — machine service fields and ledger persist.
- **Repeatable/economical**: static only.

## Stage verdict

**Fully functional (static)**.

## Findings

- Low: the input prompt's "5 days if condition < 20" downtime rule is not present; the live downtime is `conditionGain`-keyed (2/4) plus parts delay. Documented in this stage; no code defect (the live behaviour is consistent with `lat.md/machinery-labor.md`).

