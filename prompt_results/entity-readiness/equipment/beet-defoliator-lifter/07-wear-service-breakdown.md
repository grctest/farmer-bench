# 7. Wear, service and breakdown

## Scope

`applyMachineWear` computes `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` per period and persists hours and condition. Service falls due at 100 engine-hours or 500 km with `machineHoursUntilService` counting down truthfully. `runScheduledMaintenance` debits the condition-gain repair quote floored at the NAV it records; `breakdownHazard` is capped at 0.6 and evaluates on a live tick with a disclosed alert.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| Wear formula and persistence | `applyMachineWear` (`engine/machinery.ts` 252) — `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` | source-verified | Pass — returns a new machine with `condition` and `engineHours` updated, `resaleValueCents` recomputed via `withRecomputedResale` |
| Live caller each tick | `createMachinerySystem` (`engine/machinery-system.ts` 266) work-weather context + wear pass | source-verified | Pass — runs every tick on working machines |
| 100-hour service clock | `machineHoursUntilService` (`engine/machinery.ts` 227) = max(0, 100 − (engineHours − lastServiceEngineHours)) | source-verified | Pass — hours countdown published as `hoursUntilService` / `dueInHours` |
| 500 km service clock | `machineServiceOverdue` (`engine/machinery.ts` 792) checks `odometerKm >= MACHINE_SERVICE_DISTANCE_KM`; `applyMachineOdometer` accumulates 10 km per work hour every phase; `get_machinery_status` publishes `odometerKm` and `dueInKm` | source-verified | Pass — the km clock is live, gates capability (`DUE_SERVICE`) and is published |
| Odometer runs in every ruleset | `applyMachineOdometer` called from `createMachinerySystem` unconditionally (F-EQ-02 resolved) | source-verified | Pass |
| Service due disclosed | `observe-alerts.ts` 1329 emits a service alert via `machineServiceOverdue`; `get_machinery_status` publishes `hoursUntilService`, `odometerKm`, `dueInKm` | source-verified | Pass |
| `runScheduledMaintenance` cost | `machineMaintenanceCostCents` (`engine/machinery.ts` 240) = max(dealer quote for condition gain, NAV uplift) | source-verified | Pass — the quote is a positive `repair` debit and `runScheduledMaintenance` resets condition 100, `lastServiceEngineHours = engineHours`, `odometerKm = 0` |
| `breakdownHazard` math | `engine/machinery.ts#breakdownHazard` 288 = min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10)) | source-verified | Pass — 58 condition, 10 h → min(0.25, 0.01 + 0.063) = 0.073 |
| Breakdown hazard capped at 0.6 | `machineBreakdownProbability` in `createMachinerySystem` (`engine/machinery-system.ts`, cap 0.6) | source-verified | Pass — the 0.25 hazard plus fatigue/uplift is capped at 0.6 |
| Breakdown evaluates on a live tick and alerts | `createMachinerySystem` rolls the hazard, sets `outOfService`, and emits a breakdown notice | source-verified | Pass — the order pauses (`MACHINE_OUT_OF_SERVICE`) with `enablingTool: repair_machine` |

## End-to-end trace

- **Public tool/action**: `schedule_maintenance`, `repair_machine`, `get_machinery_status`, `get_notices`.
- **Schema**: `schedule_maintenance` requires `machineId`; `repair_machine` requires `machineId` and admits `conditionGain`, `vendor`, `workerId`, `express`.
- **Handler**: maintenance/repair handlers in `tools/registry/machinery-repair.ts` and `machinery-logistics.ts`.
- **Engine mutation**: `applyMachineWear` (condition, hours), `applyMachineOdometer` (km), `runScheduledMaintenance` (condition 100, clocks reset, `repair` debit), `machineBreakdownProbability` (outOfService).
- **Scheduler/Night**: `createMachinerySystem` ('machinery' tick system); `runScheduledMaintenance` on Night; `observe-alerts` service alert.
- **Persisted state**: `machine.condition`, `machine.engineHours`, `machine.lastServiceEngineHours`, `machine.odometerKm`, `machine.outOfService`.
- **Observation/alert**: `hoursUntilService`, service-due alert, breakdown notice.
- **Ledger/NAV**: `repair` debit on service, condition change revalues `resaleValueCents`.
- **Invariants**: `assertStateInvariants` (condition 0–100, hours non-negative) after invoke and at tick close.
- **Exact source symbols**: `applyMachineWear`, `machineHoursUntilService`, `machineServiceOverdue`, `machineMaintenanceCostCents`, `runScheduledMaintenance`, `breakdownHazard`, `machineBreakdownProbability`, `applyMachineOdometer`.

## Verdict

**Fully functional** for wear, service and breakdown mechanics. Both the 100-hour and 500-km clocks gate capability, alert, and are published (`hoursUntilService`, `odometerKm`, `dueInKm`). The service-after-service invariant (condition 100, hours/km reset, NAV uplift charged) holds.
