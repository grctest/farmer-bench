# 07 — Wear, service and breakdown

**Verdict: Fully functional (source-verified)**

## Evidence matrix

| # | Check | Source symbol | Evidence class | Result |
|---|---|---|---|---|
| 1 | Wear formula | `applyMachineWear` (`min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1 + overload))`) | source-verified | PASS |
| 2 | Condition and hours persisted | `applyMachineWear` writes `condition`, `engineHours` and recomputes resale through `withRecomputedResale` | source-verified | PASS |
| 3 | Service due at 100 h or 500 km | `MACHINE_SERVICE_INTERVAL_HOURS = 100`, `MACHINE_SERVICE_DISTANCE_KM = 500`, `machineHoursUntilService`, `machineServiceOverdue` | source-verified | PASS |
| 4 | Service is a dispatch gate | `machineCapabilityVerdict` → `DUE_SERVICE` (`enablingTool: 'schedule_maintenance'`) | source-verified | PASS — on either clock, and on the attachment record too |
| 5 | `machineHoursUntilService` counts down | `machineHoursUntilService(machine)` = `100 − (engineHours − lastServiceEngineHours)` | source-verified | PASS — published in `get_machinery_status` (`hoursUntilService`, `dueInHours`) |
| 6 | Night maintenance debits the condition-gain quote | `runScheduledMaintenance` → `machineMaintenanceCostCents` (floored at the NAV gain) → post `repairs`/`cash` | source-verified | PASS |
| 7 | Maintenance restores condition and resets clocks | `repairMachine(machine, 100 - condition)` + `lastServiceEngineHours = engineHours`, `odometerKm = 0` | source-verified | PASS |
| 8 | Maintenance cannot mint NAV | `machineMaintenanceCostCents = max(quote, navGain)`; `runScheduledMaintenance` refuses on insufficient cash | source-verified | PASS — no partial posting (`MAINTENANCE_DEFERRED`) |
| 9 | Service due is observable | `SERVICE_DUE` notice in `runScheduledMaintenance`; `get_machinery_status.hoursUntilService` | source-verified | PASS |
| 10 | Breakdown hazard formula | `breakdownHazard` = `min(0.25, 0.01 + 0.15 × (100−condition)/100 × min(1, hours/10))`, `machineBreakdownProbability` caps at 0.6 with neglect + cold uplift | source-verified | PASS |
| 11 | Breakdown evaluated on a live tick with disclosure | `createMachinerySystem` → `rollBreakdown`, `machineBreakdownProbability`, `pauseWorkOrder(..., 'machine breakdown', ...)`, repair quote stamped | source-verified | PASS — the pause happens in the same tick; `MACHINE_GROUNDED` notice for grounding |
| 12 | Grounding at <40 blocks work | `machineGrounded`, `GROUNDED_CONDITION = 40` | source-verified | PASS |

## Trace

- **Public tools / actions / schemas.** `schedule_maintenance` (order 47, phase `E`),
  `get_machinery_status` (phase `*`), `repair_machine` (order 46, phase `M/A/E`).
- **Registration and availability predicate.** `machineryToolEntries` → `TOOL_REGISTRY`; phase gate
  only (`schedule_maintenance` is Evening-only).
- **Handlers.** `schedule_maintenance` invoke (`machinery.ts`), `get_machinery_status` invoke.
- **Engine mutation.** `applyMachineWear` → `withRecomputedResale`; `runScheduledMaintenance` posts
  the ledger and rewrites the machine; `rollBreakdown` + `pauseWorkOrder`.
- **Scheduler / Night caller.** `createMachinerySystem` (every phase) applies wear after progress;
  `runScheduledMaintenance` and the Night passes run at `clock.phase === 'night'`.
- **Persisted state and invariants.** `machine.condition`, `engineHours`,
  `lastServiceEngineHours`, `odometerKm`, `maintenanceScheduled`, `outOfService`, `readyTick`.
  `assertStateInvariants` bounds finite condition/hours; ledger↔cash parity on the service debit.
- **Observation / alert.** `SERVICE_DUE` notice, `MAINTENANCE_COMPLETED`,
  `MAINTENANCE_DEFERRED`, `MACHINE_GROUNDED`, `get_machinery_status` (`hoursUntilService`,
  `grounded`, `outOfService`, `maintenanceScheduled`).
- **Ledger / NAV settlement.** `repairs` debit / `cash` credit for the service quote; condition
  restore raises `resaleValueCents` (NAV) at exactly the quoted gain.
- **Exact source symbols.** `src/farmbench/engine/machinery.ts#applyMachineWear`,
  `src/farmbench/engine/machinery.ts#breakdownHazard`,
  `src/farmbench/engine/machinery.ts#machineBreakdownProbability`,
  `src/farmbench/engine/machinery.ts#machineHoursUntilService`,
  `src/farmbench/engine/machinery.ts#machineServiceOverdue`,
  `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`,
  `src/farmbench/engine/machinery-system.ts#createMachinerySystem`.
- **Evidence class:** `source-verified`; the committed suite covers the overdue-service dispatch
  gate (`R-09`) and grounding pause (`R-05/R-06`) (`committed-artifact`).

## Findings raised

- **ROLLER-03 (Low)** — `mudWorkHours` overflow in `applyMachineWear` (see 04 and
  `findings-and-fixes.md`). Not a service/breakdown defect.
