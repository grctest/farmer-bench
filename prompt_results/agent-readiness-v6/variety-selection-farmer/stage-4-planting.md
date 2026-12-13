# Stage 4 - Planting

Goal: `plant_field` with field, crop and seed units, plus variety and optional seed lot; verify machine/operator binding or queueing, seed charged only on a bound order, variety identity, class-scaled yield potential and inventory-unit normalization.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tool entry | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` order 11, phase `*` mutation blocked at Night (`field-work.ts:288-300`) | source-verified |
| Required args | field, crop and `seed_units`/`seedUnits` per description and `createPlantingWorkOrder` validation | source-verified |
| Machine/operator | optional: "Pass machine_id and operator to bind exactly those resources; omit both to auto-bind a free capable pair or queue, and supplying only one is refused with VALIDATION_ERROR" (`field-work.ts:296-298`); auto-bind in `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` (`:269-470`) | source-verified |
| Queue path | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` (`:2615-2635`) annotates `workOrderId`/`workOrderStatus`/`enablingTool: activate_work_order` when binding fails | source-verified |
| Seed charge | charged only when the order holds a real machine/operator (`src/farmbench/tools/registry-work-order-planting.ts:1602` comment; `src/farmbench/engine/scheduler/index.ts#runScheduler` posts seed expense once on first bind) | source-verified |
| Variety validation | requested variety validated before the zoned/legacy path (`registry-work-order-planting.ts:760-766` set the variety yield factor from engine/catalog truth) | source-verified |
| Seed lot variety match | `src/farmbench/engine/input-market.ts:1339`, `:1388`: a lot variety must equal the requested variety (or none) | source-verified |
| Seed-lot eligibility | `src/farmbench/engine/varieties.ts#seedLotPlantingEligibility` (`:377-405`): unlicensed trait seed -> `SEED_LICENSE_REQUIRED` (`relicense_seed`), broken seed chain -> `SEED_CHAIN_REQUIRED` (`order_input`) | source-verified |
| GDD target clamp | `clampVarietyGddTarget` (`src/farmbench/engine/crop-completion.ts:734-758`) keeps a caller target within 10% of the catalog target | source-verified |
| Variety traits | `resolveVarietyTraits` (`crop-completion.ts:414-445`) from catalog row or engine variety; applied to frost soil gate (`:843-856`), yield (`:1047`), water/pest sensitivities (`:1057-1075`), stand identity (`:1102-1108`) | source-verified |
| Yield potential | `yieldPotential` with soil-class multiplier and planting fitness (`crop-completion.ts:1035-1047`) | source-verified |
| Unit normalization | seed units resolved through `seedRateSeedsPerAcre` (`src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`) and the population consistency check (`crop-completion.ts:770-790`) | source-verified |
| Saved-trait violation | `savedSeed` defaults `traitLicensed:false`; `relicense_seed` clears it at a posted fine (`inputs.ts:513-530`; `src/farmbench/engine/input-market.ts#relicenseSeedLot`) | source-verified |

## Trace

`plant_field` -> `createPlantingWorkOrder` (validate crop/variety/seed rate) -> zoned or legacy builder -> `maybeActivateCropWorkOrder`/`bindRunnableCropWorkOrder` (explicit or auto-bound machine + qualified operator, else queued with activation hint) -> scheduler first bind charges seed and posts expense -> completion `applyCropWorkOrderCompletion` -> `applyPlantCompletion` -> stand with variety id, clamped GDD target, variety yield factor and sensitivities. Caller-supplied variety GDD target is clamped; caller variety yield factor is never read (the tool derives it).

## Verdict

Functional (source-verified). VS-02 (plant requires machine_id and operator with no auto-bind) is resolved in current source.
