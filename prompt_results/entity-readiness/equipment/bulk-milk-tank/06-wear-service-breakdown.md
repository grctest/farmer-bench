# Stage 6 — Wear, service and breakdown

**Stage verdict: Fully functional**

Seed/ruleset/opening/horizon: `audit-bulk-tank-2026` / `realism_v1` / `standard` / day 1–365. Runtime not re-probed.

## End-to-end trace

| Gate | Evidence class | Exact source / reality |
|---|---|---|
| Exposed — maintenance/scheduling tools | source-verified | `schedule_maintenance` / `manage_shop` surface (machinery + shop domains), `repair_machine` (`tools/registry/machinery-repair.ts#repairToolEntries`), registered once; `engine/machinery-system.ts#createMachinerySystem` (258) is the TickSystem entry point. |
| Executed — wear formula | source-verified | `engine/machinery.ts#applyMachineWear` (265): `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1+overloadUplift))`, condition reduced through `#withRecomputedResale` (561) so NAV never goes stale. Cold-season `COLD_WEAR_MULTIPLIER = 4` (167) vs mild wearFactor 0.5. Callers: `machinery-system.ts:497/518` (worked machines with field weather), `registry-livestock.ts:1837` (parlor collect), `registry/inputs.ts:998`. |
| Executed — service interval and quote | source-verified | `MACHINE_SERVICE_INTERVAL_HOURS = 100` (237), `MACHINE_SERVICE_DISTANCE_KM = 500` (657); `machineHoursUntilService` (240); `engine/machinery-system.ts#machineServiceOverdue` gates `runScheduledMaintenance` (2680–2711) which emits `SERVICE_DUE` naming `schedule_maintenance`, then at Night charges `machineMaintenanceCostCents` = `max(dealerRepairQuoteCents(conditionGain), NAV uplift)` (machinery.ts:253–262), floored at the restored NAV so service cannot mint book value. Insufficient cash defers with `MAINTENANCE_DEFERRED` and no partial posting (2724–2746). |
| Executed — breakdown hazard | source-verified | `engine/machinery.ts#breakdownHazard` (301) = `min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))`; `#machineBreakdownProbability` (317) layers neglect and cold-start uplifts capped at 0.6; `#rollBreakdown` (446) draws the seeded `machinery` stream, `machinery-system.ts:426` applies PPE discount. Breakdowns post `outOfService`/`readyTick` and pause work orders. |
| Effective — a degrading tank cools less well | source-verified | `engine/dairy-operations.ts#bulkTankCoolerCapacityCPerTick` (598) multiplies base capacity by `machineWorkRateFactor(tank.condition)`; `engine/machinery.ts#machineWorkRateFactor` (375) returns 1 at condition ≥70, 0.8–0.9 at 40–69, and 0 below `GROUNDED_CONDITION = 40` (651, `#machineGrounded` 722). `bulkTankServiceable` rejects grounded/out-of-service tanks (dairy-operations.ts:587), so a deteriorating tank genuinely loses cooling and a grounded one cannot cool at all. |
| Observable / recoverable | source-verified | `SERVICE_DUE`, `MAINTENANCE_DEFERRED`, cold-exposure and breakdown notices name `schedule_maintenance`/`repair_machine`; `machineHoursUntilService` is published through readouts. |
| Settled / durable | source-verified | All condition writes route through `#withRecomputedResale`; NAV folded in `scoring.ts:780`; invariants at dispatcher.ts:1620 and tick.ts:117. |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Wear = min(5, hours×wearFactor×0.1×weatherWearMultiplier) | source-verified | `machinery.ts#applyMachineWear`, `#weatherWearMultiplier` |
| Cold wearFactor 4 vs 0.5 mild | source-verified | `machinery.ts#COLD_WEAR_MULTIPLIER` (167) |
| Service due at 100 h / 500 km, quote floored at NAV | source-verified | `machinery.ts#machineHoursUntilService`, `#MACHINE_SERVICE_DISTANCE_KM`, `#machineMaintenanceCostCents`; `machinery-system.ts#runScheduledMaintenance` |
| Breakdown min(0.25, 0.01+0.15×conditionFactor×hoursFactor), total cap 0.6 | source-verified | `machinery.ts#breakdownHazard`, `#machineBreakdownProbability` |
| Condition reaches cooling math (1 / 0.8–0.9 / 0 bands) | source-verified | `dairy-operations.ts#bulkTankCoolerCapacityCPerTick`; `machinery.ts#machineWorkRateFactor` |

## Notes

- The tank's own condition decays through the Night cold-exposure pass (`machinery-system.ts#applyMachineColdExposure`) and is restored by repair/service; there is no separate per-cooling-cycle `applyMachineWear` call for the tank. The prompt's decisive gate — "a condition number that never reaches cooling math is a finding" — passes, because condition feeds `bulkTankCoolerCapacityCPerTick` on every tick.
- Mud/frozen/forced wear multipliers (stage 3) apply where an operator forces field work; they are not applied to a stationary cooler, which has no field-trafficability context.

Back to [pack index](README.md).
