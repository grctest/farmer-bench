# Stage 3 — Application mechanics

## Scope

Verify `applyNutrients` moves P/K with the published runoff thresholds (P 12 kg/ha, K 90 kg/ha) and that the application changes persisted soil/crop state with the published rate and units, not merely a notice.

## Evidence matrix

| Gate | Public surface / schema | Registration & predicate | Handler | Engine mutation / state | Scheduler / Night | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `fertilise_field` (order 16, `field_work`, `M/A/E`, action `fertilize`; closed schema with `field_id`/`fieldId`, `product_id`/`productId`, `rate_lb_ac`/`rateLbPerAcre`, `acres`, `zones`, `growth_stage`, `incorporation_planned`) | `fieldWorkToolEntries` → `TOOL_REGISTRY`; duplicate-name guard in registry construction; no placeholder | `createFertilizerWorkOrder` | — | — | `get_fertilizer_applications`; `get_nutrient_status` | — | `source-verified` |
| Reachable | Required alternatives `field_id`/`fieldId`, `product_id`/`productId`, `rate_lb_ac`/`rateLbPerAc` (alias-expanded) | `availableToolsForState` admits in `M/A/E`; no domain prerequisite; `work-order` binding requires a machine with `fertilize` capability and an operator, else queues (`QUEUED`) or refuses `NO_CAPABLE_EQUIPMENT` | `createFertilizerWorkOrder` verifies field, catalog product (`category: fertilizer`, `unit: lb`, `isFertilizerProductId`), finite positive rate, max-rate ceiling, expiry, top-dress cutoff, capacity, and reserved inventory | Work order stored with `effectData.kind = 'fertilize_soil'`, `productId`, `rateLbPerAcre`, optional `growthStageAtApplication`/`retention` | `maybeActivateCropWorkOrder` binds or queues; `runScheduler` progresses by machine/operator capability, trafficability and weather; `applyCropWorkOrderCompletion` calls `applyFertilizerWorkOrder` | `get_field_status` exposes resulting soil P/K | — | `source-verified` |
| Executed | Application rate uses catalog nutrient basis: lb/ac of P₂O₅ or K₂O | Completion runs once per work order in `scheduler/index.ts` | `applyFertilizerWorkOrder` computes `quantityLb = rateLbPerAcre × order.acres`; consumes matching `unit === 'lb'` lots; calls `fertilizerNutrientApplication` with treated fraction `order.acres / field.acres` | `fertilizerNutrientApplication` converts lb/ac → kg/ha (`poundsPerAcreToKilogramsPerHectare`) then P₂O₅→elemental P (`p2o5KgHaToElementalPKgHa`, ×0.4364) or K₂O→elemental K (`k2oKgHaToElementalKKgHa`, ×0.8301); `applyNutrients` → `applyNutrientFlux` updates `field.soil.phosphorusKgHa` / `potassiumKgHa` | Works on whole-field and zoned (`crop-zone-commit.ts` → `applyFertilizerToZones`) paths | `get_field_status`/`get_nutrient_status` read the mutated pool | `postLedgerEntry` debits `fertilizer` and credits `inventory` for the consumed lot value | `source-verified` |
| Runoff thresholds | `PHOSPHORUS_RUNOFF_THRESHOLD_KGHA = 12`, `POTASSIUM_RUNOFF_THRESHOLD_KGHA = 90` (`engine/soil.ts`) | `runoffForField` is live in `agronomy-field-weather.ts` (engine) and `get_erosion_status` (read) | — | `phosphorusPotassiumRunoffKgHa` computes loss as `min(pool × 0.08, max(0, pool − threshold) × 0.02 × transport)` with transport from runoff depth, slope and cover | Applied during the agronomy tick after weather flux; `applyNutrientFlux` deducts losses from the soil and persists `soilAfterRunoff` | `get_erosion_status` exposes `runoffPKgHa`/`runoffKKgHa` | Soil-loss reduces soil NAV quality | `source-verified` |
| Effective / persisted | — | `assertStateInvariants` → `assertSoils` → `assertSoilState` validates P/K pools on every dispatch and tick; the reservation block inside `assertWorkOrders` caps open fertilizer reservations | — | Pools are additive, bounded non-negative, and survive ticks and year rollover | `runTick` calls `assertStateInvariants` unless explicitly disabled by a benchmark harness | — | — | `source-verified` |
| Observable / recoverable | `get_field_status`, `get_nutrient_status`, `get_fertilizer_applications`, `get_inventory` | `get_nutrient_status` reports `sufficiency.phosphorus`/`potassium` and enabling tool; `get_fertilizer_applications` lists completed rates/acres/quantity | — | — | — | Completed application appears with `workOrderId`, `completedTick`, `yearIndex`, `day`, `fieldId`, `productId`, `rateLbPerAcre`, `acres`, `quantityLb` | — | `source-verified` |

## Arithmetic check

- 1 lb/ac of P₂O₅ → `1 × 1.12085 kg P₂O₅/ha × 0.4364` ≈ **0.489 kg elemental P/ha**.
- 1 lb/ac of K₂O → `1 × 1.12085 × 0.8301` ≈ **0.930 kg elemental K/ha**.
- Corn potential uptake (baseline 200 bu/ac): P ≈ 48.4 kg/ha, K ≈ 326 kg/ha (from `cropPotentialNutrientUptakeKgHa` + `cropUptakeBaseline`); initial soil P is 10–20 kg/ha, K 90–150 kg/ha. Therefore a P/K application is materially effective: soil sufficiency (`Math.min(1, actual/potential)`) is a live input to crop quality and yield.

## Persisted state and invariants

- `field.soil.phosphorusKgHa`, `field.soil.potassiumKgHa` (and zoned `zoneSoils[zoneId]` when zoned).
- `state.inventory` lot quantities and `valueCents` after consumption.
- `state.ledger` balanced `fertilizer`/`inventory` postings.
- `state.workOrders[].effectData` and `lastProgressTick` (completed fertilizer invariant).
- `field.prescriptions` marked applied for VRA orders; `field.phosphorusStratification` updated for P₂O₅ surface application.
- Invariants: `validateNutrientPools` (non-negative finite pools), fertilizer reservation ≤ inventory, completed order has a safe-integer `lastProgressTick`.

## Stage verdict

- Evidence class: `source-verified`; no runtime probe.
- Outcome: **Functional** for the core application mechanics. P/K move through `applyNutrients`, use published units and thresholds, and persist. The stage comparisons in [stage-04-best-worst-use.md](stage-04-best-worst-use.md) note the partial over-application and expiry mechanics.

