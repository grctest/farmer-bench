# Stage 2 — Establishment

Audit context: seed `--seed 1` (recorded; not probed), ruleset `realism_v1`, opening scenario `standard`, 40-acre `F-001` with two 20-acre zones, horizon 365 days / 1,460 ticks. Evidence class: `source-verified`.

Scope: `order_input` for seed/plugs, `raise_transplants`/`plant_transplants` where a compatible crop exists, and `plant_field`; verify catalog crop compatibility, seed units, next-morning delivery, work-order binding or queueing, and stand creation into `createCropStand`.

## Verdict

**Functional** for the mechanics; the zoned-only planting constraint (minimum 20 acres) is what triggers the stage-6 capacity deadlock (FF-06).

## Evidence matrix

| Gate | Required | Public tool/action + schema | Registration / availability | Handler / engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed — seed | `seed-cut_flowers` product in seed catalog | `order_input` (`productId`, `quantity`) | `inputsToolEntries` | `placeInputOrder` | delivery applied on morning tick | `scheduledInputOrders` | `get_input_market` quote/ETA | cash debit on order | `catalog/data/products/seed.json` (`seed-cut_flowers` 8 c/seed; `plug-cut_flowers` 45 c/cell) | source-verified | Pass |
| Seed units | seeds/seed not lb/bu | `plant_field` seed rate is `seeds/ac` (45,000) | `createPlantingWorkOrder` | `seedRateSeedsPerAcre` converts rate | seed expense charged once at activation | — | `populationFactor` in stand | `crop seed expense` ledger line | `catalog/seed-populations.ts#seedRateSeedsPerAcre`, `catalog/data/crops/cut_flowers.json` | source-verified | Pass |
| Crop compatibility | hull/stand for `cut_flowers` | `plant_field crop=cut_flowers` | `createPlantingWorkOrder` | `applyCropWorkOrderCompletion` → `createCropStand` | `runScheduler` completes the work order | `field.cropStand` + `flowerCutting` | `get_field_status` stand | seed expense only | `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `engine/phenology.ts#createCropStand` | source-verified | Pass |
| Flower soil plan | `flowerCutting` persisted with catalog windows | automatic from `crop.cutting` | — | `createFlowerCuttingState({expectedCutsPerYear:4, windows:[Jun1–20,Jul1–20,Aug1–20,Sep1–20]})` | — | `CropStand.flowerCutting`; invariant `flowerCutLedgerError` | `get_field_status` `flowerCutting.*` | — | `engine/flower-contract.ts#createFlowerCuttingState`, `crop-completion.ts` ~line 1157 | source-verified | Pass |
| Transplants / plugs | `cut_flowers` compatible with transplant batch | `raise_transplants` / `plant_transplants` | `TRANSPLANT_CROPS.cut_flowers` present | `advanceTransplantNight`, `applyPlantCompletion` | `runScheduler` | transplant batch + stand | greenhouse/observation batch health | input + labour | `engine/transplants.ts#TRANSPLANT_CROPS` (line 51), `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | source-verified | Pass |
| Planting scope | works on a zoned field | `plant_field` with `zoneId`/`zones[]` | `createPlantingWorkOrder` | `planPlantFanout` books whole zones | scheduler | `bookedAcres = sum(zone.acres)` | — | seed expense per booked zone | `tools/registry-work-order-planting.ts` lines 2007–2144 | source-verified | Note: whole-zone only (min 20 ac → FF-06) |
| Work-order binding | binds or queues with actionable path | `create_work_order`/`activate_work_order` | `createPlantingWorkOrder` | `maybeActivateCropWorkOrder` | `runScheduler` | `workOrders[]` | enabling tool on unbound order | fuel/seed on bind | `tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | source-verified | Pass |
| Population target | flower stand keeps catalogue target | auto on plant | — | `flowerTargetPopulation` persisted when no caller target | — | `targetPlantsPerAcre` | `get_field_status` | — | `tools/registry-work-order-planting.ts` lines 1095–1114 | source-verified | Pass |

## Trace notes

- `isFlowerCropId` gates the flower branch; a flower crop without a catalog `cutting` plan throws at stand creation (`applyCropWorkOrderCompletion`), so no silent grain path exists.
- `order_input` next-morning delivery is enforced: planting before delivery is a `NEEDS_INPUT_DELIVERY` rejection (`inputsToolEntries`), not a silent no-op.
- `createCropStand` receives `yieldUnit: 'bunch'` (from `yield_ceiling.unit.split('/')[0]`) and `valuation.kind: 'annual'` with `harvestCostCentsPerUnit = 20%` of the 650 c bunch price.
- `expectedCutsPerYear = 4`, and `yieldPotentialPerAcre = annualYieldPotentialPerAcre / 4`; at full potential one 20-acre opening zone therefore carries ≈ 3,000 × 20 = 60,000 bunches per cut (less with soil/planting factors), which is the arithmetic root of FF-06.

