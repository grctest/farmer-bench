# Stage 7 — Wear, service and breakdown

**Stage verdict: Fully functional.** Evidence: source-verified.

## Requirement → implementation trace

| Requirement | Source authority | Evidence |
|---|---|---|
| `applyMachineWear = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)`, hours/condition persisted | `engine/machinery.ts#applyMachineWear` (265–295): `baseWear = hours × wearFactor × 0.1`, `wearPoints = min(5, baseWear × weatherMultiplier × (1+overloadUplift))`, writes `withRecomputedResale(machine, condition)` + `engineHours` | source-verified |
| Service due at 100 engine-hours or 500 km; `machineHoursUntilService` truthful | `MACHINE_SERVICE_INTERVAL_HOURS=100`, `MACHINE_SERVICE_DISTANCE_KM=500`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#applyMachineOdometer` (unconditional every phase) | source-verified |
| `runScheduledMaintenance` debits condition-gain quote floored at NAV | `machinery-system.ts#runScheduledMaintenance` (2680–2802): `costCents = machineMaintenanceCostCents(machine)` (= `max(dealerRepairQuoteCents(conditionGain), NAV uplift)` per `machinery.ts#machineMaintenanceCostCents`), applies balanced `{repairs debit, cash credit}`, restores condition to 100 and resets odometer/hours | source-verified |
| `breakdownHazard = min(0.25, 0.01 + 0.15×((100−c)/100)×min(1,h/10))` evaluated on a live tick with alert | `machinery.ts#breakdownHazard` (301–311); `#machineBreakdownProbability` caps uplifted total at 0.6; `createMachinerySystem` rolls `rollBreakdown` per working machine per tick and emits notices | source-verified |
| Odometer live in all rulesets | `machinery-system.ts#applyMachineOdometer` called unconditionally (line 671) — resolves prior F-EQ-02 | source-verified |

## Complete loop trace

Exposed: `schedule_maintenance` (order 47, phase `E`) and status tools provider-visible; `SERVICE_NOT_DUE`/`MAINTENANCE_ALREADY_SCHEDULED` guard paths. ✅ Reachable: due detection from persisted hours/odometer, not caller label; `get_machinery_status` reports `hoursUntilService`, `dueInHours`, `odometerKm`, `dueInKm`. ✅ Executed: Night `runScheduledMaintenance` runs on explicit booking or crossed interval; insufficient cash defers with `MAINTENANCE_DEFERRED` and no partial posting. ✅ Effective: condition restored, NAV recomputed via canonical seam, cash debited once. ✅ Observable: `SERVICE_DUE`, `MAINTENANCE_DEFERRED`, `MAINTENANCE_COMPLETED`, `MACHINE_GROUNDED`, breakdown notices with enabling tools. ✅ Settled/durable: single-writer `withRecomputedResale`, invariants checked. ✅ Repeatable: seeded hazard, bounded. ✅

## Evidence matrix

| Symbol | What it proves | Class |
|---|---|---|
| `machinery.ts#applyMachineWear/#weatherWearMultiplier` | wear formula and multipliers | source-verified |
| `machinery.ts#machineHoursUntilService/#machineServiceOverdue/#MACHINE_SERVICE_DISTANCE_KM` | dual service clock | source-verified |
| `machinery-system.ts#applyMachineOdometer` (671 call) | odometer all phases/rulesets | source-verified |
| `machinery.ts#machineMaintenanceCostCents/#breakdownHazard/#machineBreakdownProbability` | quote floor + hazard cap | source-verified |
| `machinery-system.ts#runScheduledMaintenance/#createMachinerySystem` | live Night service + breakdown roll | source-verified |

## Findings

None. Cold-wear `COLD_WEAR_MULTIPLIER` and `COLD_START_UPSET_PCT` are now exported authorities with live callers (resolved since prior audit); cold-exposure NAV loss is capped at 6 nights (prior BT9-COLD-CAP resolved).
