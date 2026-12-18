# Stage 7 — Wear, service and breakdown

**Stage verdict: Fully functional**
**Evidence class: source-verified** (static). No runtime probe was performed; no dispatcher success is claimed.

## Scenario / provenance
Seed / ruleset / opening scenario / horizon: **none used** (source-only). Source arithmetic can prove an interval; a fixed-seed 365-day roll of the hazard dice was not performed.

## Requirement
`applyMachineWear = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` persisted; service at 100 h / 500 km with truthful countdown; maintenance debits condition-gain quote floored at NAV; `breakdownHazard = min(0.25, 0.01 + 0.15×(100−condition)/100 × min(1,hours/10))` capped 0.6 evaluated live with disclosed alert.

## Evidence matrix

| Gate | Verdict | Source symbol | Evidence |
|---|---|---|---|
| Wear formula | Pass | `machinery.ts#applyMachineWear` (265-295), `MACHINE_SERVICE_INTERVAL_HOURS=100` (237) | `wearPoints = min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1+overload))`; condition and `engineHours` persisted via `withRecomputedResale`. |
| Service countdown | Pass | `machinery.ts#machineHoursUntilService` (240-247), `#machineServiceOverdue` (747-755), `MACHINE_SERVICE_DISTANCE_KM=500` (657) | `100 − (engineHours − lastServiceEngineHours)`; overdue when hours ≤0 or odometer ≥500. |
| Maintenance debit + floor | Pass | `machinery-system.ts#runScheduledMaintenance` (2680-2802), `machinery.ts#machineMaintenanceCostCents` (253-262) | `cost = max(condition-gain repair quote, NAV uplift)`; `repairs debit / cash credit` posted; insufficient cash defers with `MAINTENANCE_DEFERRED`, no partial posting. |
| Odometer unconditional | Pass | `machinery-system.ts#applyMachineOdometer` called at 671 (every phase, every ruleset), defined 2361 | Resolved F-EQ-02; 500 km clock live in all rulesets. |
| Breakdown hazard formula | Pass | `machinery.ts#breakdownHazard` (301-311), `#machineBreakdownProbability` (317-335) cap 0.6 | Standalone cap 0.25; base `0.01+0.15×condFactor×hoursFactor`; neglect/cold uplift capped at 0.6. |
| Live roll + alert | Pass | `machinery-system.ts#rollBreakdown` call (476-483), `broken` handling (484-509,553-569), `get_machinery_status` exposes `outOfService`/`readyTick`; `observe-alerts.ts:4422` maps `MACHINE_BREAKDOWN → repair_machine` | Breakdown evaluated with `uniform(seed,'machinery',day,...)` on a live tick; stamps `outOfService`, `readyTick`, `repairTimeDays`, pauses the order; status/alerts disclose enabling tool. |

## Complete trace
- **Public tool/action + schema:** `schedule_maintenance` / maintenance booking; `repair_machine`; `get_machinery_status` for dueInHours/dueInKm, outOfService, readyTick.
- **Registration / availability predicate:** machinery tick system; `machineServiceOverdue` blocks binding (`DUE_SERVICE`) with `enablingTool: 'schedule_maintenance'`.
- **Handler:** `createMachinerySystem` computes wear/hazard/downtime on each active order's progressed hours.
- **Engine mutation:** `withRecomputedResale` condition/resale, `engineHours`, `outOfService`, `readyTick`, `workshopJobId`; Night maintenance heals condition and resets hour/km clocks.
- **Scheduler/Night caller:** `runScheduledMaintenance` at Night (machinery-system.ts:673); notice `SERVICE_DUE` when overdue, `MAINTENANCE_COMPLETED`/`MAINTENANCE_DEFERRED` on outcome.
- **Persisted state / invariants:** `machine.condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `readyTick`; invariants at effect/tick boundaries.
- **Observation / alert:** `SERVICE_DUE`, `MACHINE_GROUNDED`, `MACHINE_BREAKDOWN`→`repair_machine`, condition-service alert; `get_machinery_status` fields.
- **Ledger / NAV settlement:** maintenance posts `repairs debit / cash credit`; NAV recomputed from the stable full-condition basis so repair cannot compound book (`withRecomputedResale`).
- **Exact source symbols:** `engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#machineMaintenanceCostCents`, `#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM`; `engine/machinery-system.ts#createMachinerySystem`, `#runScheduledMaintenance`, `#applyMachineOdometer`.

## Resolved since prior audit
- **F-EQ-02 (odometer live only in realism ruleset):** resolved — `applyMachineOdometer` runs unconditionally every phase/ruleset (verified call site line 671).
- **"Invariants only at effect/tick boundaries":** resolved — dispatcher calls `assertStateInvariants` on post-invoke state (`runner/dispatcher.ts:1620`).

## Findings
None at this stage.

Back to the [pack index](README.md).
