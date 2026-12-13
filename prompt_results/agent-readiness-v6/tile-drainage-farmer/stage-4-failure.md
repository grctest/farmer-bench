# Stage 4 - Failure

Trace storm blowout probability, automatic repair-order creation, `repair_tile`, activation/recovery, engine-derived repair cost, and duplicate-repair prevention.

Verdict: **Functional** with residual order-binding friction (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `repair_tile` registered once in `src/farmbench/tools/registry/infrastructure.ts` (`infrastructure.ts:1002-1098`), domain `operations`, phase M/A/E. |
| Reachable | Requires a field with a blown-out tile (`NO_BLOWOUT` otherwise) and cash (`INSUFFICIENT_CASH` naming `borrow_operating_line`, `:1015-1025`). |
| Executed | `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` draws `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField` (`agronomy-field-weather.ts:85-124`) from `stormTileBlowoutProbability` (`src/farmbench/engine/tile-drainage.ts:519-...`), applies `applyTileBlowout` (`:592-611`) and queues a `construct` work order with `effectData: { kind: 'repair_tile', repairCostCents }` (`agronomy-field-weather.ts:158-262`), persisting `workOrderIdSequence` (`agronomy.ts:2195-2206`). |
| Repair cost | `tileBlowoutRepairCostCents` = acres x installed cost x 0.08 (`tile-drainage.ts:560-570`), engine-derived in both paths. |
| Duplicate prevention | No second order while one is pending (`agronomy-field-weather.ts:170-177`); `repair_tile` completes the pending order and sets its cost to 0 (`infrastructure.ts:1048-1086`) so the cost posts once. |
| Recovery | `repairTileBlowout` clears the blowout/outlet and restores condition >= 0.9 (`tile-drainage.ts:625-635`); the alert names `repair_tile` (`observe-alerts.ts:1166-1172`). |
| Effective | The blowout throttles the coefficient to 15% (`tile-drainage.ts:196`), so the drainage loss is real until repair. |

## Trace

- Blowout: storm-scaled probability (rain/25, wind over 8 m/s, slope/15, condition, age, blocked outlet, controlled retention) bounded at 0.95, drawn on the `weather` stream keyed by the absolute day and field id (`agronomy-field-weather.ts:190-205`).
- Auto order: operation `construct`, no machine/operator at creation; the scheduler binds a capable machine and qualified operator when it dispatches (`src/farmbench/engine/scheduler/index.ts:1200-1310`). Completion posts the repair through `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion` (`crop-interventions.ts:178-232`).
- Direct tool: pays `tileBlowoutRepairCostCents`, repairs, and completes the pending order exactly once.
- Residual: if the farm owns no `construct`-capable machine/operator, the queued order never dispatches (D-08), but the direct `repair_tile` path works independently, so the loop is not blocked.
