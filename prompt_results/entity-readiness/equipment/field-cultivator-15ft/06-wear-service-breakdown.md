# Stage 6 — Wear, service and breakdown

**Stage verdict: Fully functional**

## Claim under test

`applyMachineWear` adds `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` per event with cold-season wearFactor 4 vs mild 0.5; service is due at 100 engine-hours or 500 km via `machineHoursUntilService`/`runScheduledMaintenance` at the condition-gain repair quote floored at restored NAV; `breakdownHazard = min(.25, .01 + .15×((100-condition)/100)×min(1,hours/10))` capped at 0.6; `machineWorkRateFactor` (1 at ≥70, 0.8–0.9 at 40–69, 0 below 40) reduces real acres and therefore seedbed quality.

## Evidence matrix

| Aspect | Finding | Exact source symbol / file | Evidence class |
|---|---|---|---|
| Wear formula | `baseWear = hours × wearFactor × 0.1`; `wearPoints = min(5, baseWear × weatherMultiplier × (1+overloadUplift))`; condition write via `withRecomputedResale` | `src/farmbench/engine/machinery.ts#applyMachineWear` (~L265-295) | source-verified |
| Cold vs mild factor | Night pass uses `(freezing ? COLD_WEAR_MULTIPLIER : 0.5)`; `COLD_WEAR_MULTIPLIER=4` | `src/farmbench/engine/machinery-system.ts` (~L438-440); `machinery.ts#COLD_WEAR_MULTIPLIER` (~L167) | source-verified |
| Service interval 100 h | `MACHINE_SERVICE_INTERVAL_HOURS=100`; `machineHoursUntilService = max(0, 100 - (engineHours - lastServiceEngineHours))` | `machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS`, `#machineHoursUntilService` (~L237-247) | source-verified |
| Service interval 500 km | `MACHINE_SERVICE_DISTANCE_KM=500`; `machineServiceOverdue` checks odometer | `machinery.ts#MACHINE_SERVICE_DISTANCE_KM` (~L657), `#machineServiceOverdue` (~L747-755) | source-verified |
| Service quote floored at NAV | `machineMaintenanceCostCents = max(dealer condition-gain quote, NAV uplift)` | `machinery.ts#machineMaintenanceCostCents` (~L253-262) | source-verified |
| Night service runs | `runScheduledMaintenance` posts the quote, restores condition to 100, resets hour + odometer clocks, defers with `MAINTENANCE_DEFERRED` if cash short | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` (~L2680-2768) | source-verified |
| Service-due notice | `SERVICE_DUE` notice naming `schedule_maintenance` when overdue | same (~L2697-2711) | source-verified |
| Breakdown hazard | `breakdownHazard = min(0.25, 0.01 + 0.15×conditionFactor×hoursFactor)`; `machineBreakdownProbability` caps uplifted total at 0.6 | `machinery.ts#breakdownHazard`, `#machineBreakdownProbability` (~L301-335) | source-verified |
| Work-rate factor | 1 at ≥70; 0.8–0.9 for 40–69; 0 below `GROUNDED_CONDITION=40` | `machinery.ts#machineWorkRateFactor` (~L375-382) | source-verified |
| Work-rate reduces acres | productive hours × workRateFactor → acres → later seedbed quality/weed state | `scheduler/index.ts` (~L1108-1116); `crop-operations.ts#machinePhysicsForOrder` (~L437) | source-verified |
| Tillage own break curve | `tillageImplementBreakageHazard` (cap 0.12) keyed by implement id at Night for `till_soil`/`deep_till` | `machinery-system.ts#tillageImplementBreakageHazard` (~L1725), wear pass (~L441-475) | source-verified |
| Odometer unconditional | `applyMachineOdometer` runs the Night pass in every ruleset (F-EQ-02 resolved) | `machinery-system.ts#applyMachineOdometer` (~L2361), called ~L671 | source-verified |

## Full trace

- **Public tool / action.** `schedule_maintenance {machineId}`, `repair_machine` (stage 7), `configure_machine`; `get_machinery_status` publishes condition/hours/service/wear.
- **Registration/availability.** Maintenance/dealer tools in `machineryToolEntries`/`shopToolEntries`; `schedule_maintenance` enabled by `SERVICE_DUE`/`DUE_SERVICE` notices.
- **Handler → engine mutation.** `schedule_maintenance` stamps `maintenanceScheduled`; Night `runScheduledMaintenance` posts the exact quoted cost, restores condition via `repairMachine(machine, 100-condition, 0)`, resets `lastServiceEngineHours` and `odometerKm`. Wear pass applies `applyMachineWear` and rolls `rollBreakdown`/structural break; a failure stamps `outOfService`, `readyTick`, `repairQuote.days` and resume ids.
- **Scheduler/Night.** `createMachinerySystem` wear/service pass runs per phase; breakdown sets `MACHINE_BREAKDOWN`/`MACHINE_GROUNDED` notices.
- **Persisted state / invariants.** `machine.condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick` persisted; post-invoke invariants validate finite bounds and resume ids.
- **Observation.** `get_machinery_status` publishes hours/service state; `SERVICE_DUE → schedule_maintenance`, `MACHINE_BREAKDOWN → repair_machine`, `OVERDUE_ORDER → get_work_order_resume` (`observe-alerts.ts#NOTICE_TOOL_BY_CODE`).
- **Ledger/NAV.** Service posts one `repairs` debit / `cash` credit at the NAV-floored quote; condition write recomputes resale from the stable basis (no NAV mint). Breakdown downtime is time, not a second cash charge.
- **Recovery.** Due service → `schedule_maintenance`; deferred for cash → `borrow_operating_line`; breakdown → `repair_machine`/`get_work_order_resume`.

Back to [index](README.md).
