# Stage 3: Application mechanics

Entities `seed-*` / variety ids. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | `plant_field` is a single `field_work` entry (`src/farmbench/tools/registry/field-work.ts`); handler `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts:723`). | source-verified |
| Reachable | Requires a free field, a seed rate, a priceable crop, trafficable soil, and (in a catalog-backed run) seed inventory (`src/farmbench/tools/registry-work-order-planting.ts:1084-1089, 1551-1555`). | source-verified |
| Executed | The scheduler completes the plant order and dispatches `plant_crop` to `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts`). |
| Population computed | `seedRateSeedsPerAcre` converts lb/bu/seeds rates via the provisional seed-count table; `seedPopulationForCrop` derives planted and final-stand populations and band acceptance (`src/farmbench/catalog/seed-populations.ts:203-265`). | source-verified |
| Population persisted | `populationFactor = min(1, seedUnits/targetUnits)` is passed into `createCropStand` as the stand's `populationFactor` (`src/farmbench/tools/registry-work-order-planting.ts:1031-1038`; `src/farmbench/engine/crop-completion.ts:1116`). |
| Variety changes the crop | Variety choice stamps `varietyId`, `varietyYieldFactor` and `varietyGddTarget`; completion clamps the GDD target to the catalog maturity and multiplies the yield potential by the variety factor (`src/farmbench/tools/registry-work-order-planting.ts:723-771`; `src/farmbench/engine/crop-completion.ts:1031-1050, 1100-1116`). | source-verified |
| Early/late ranking | `rankVarieties` discounts maturity shortfall and frost risk (`src/farmbench/engine/varieties.ts:198-238`), and `rankVarietiesCanonical` merges engine and catalog rows (`:279-327`). | source-verified |
| Seed consumed once | Catalog-backed runs consume the matching seed lots after the order binds (`src/farmbench/tools/registry-work-order-planting.ts:1599-1620`). | source-verified |

## Trace

- Public tool: `plant_field` (`src/farmbench/tools/registry/field-work.ts`).
- Handler: `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts:723`).
- Scheduler/Night caller: `maybeActivateCropWorkOrder` (`:1599-1601`); completion through `applyCropWorkOrderCompletion`.
- Engine mutation: seed inventory consumption, ledger posting, `CropStand` creation with population, variety and GDD target (`src/farmbench/engine/crop-completion.ts:1116`).
- Persisted state/invariants: `CropStand { populationFactor, varietyId, gddTarget, plantingFitness }` checked by `assertCropStands` (`src/farmbench/engine/state/invariants.ts`).
- Observation: `get_field_status` stand rows; `get_seed_population_guide` (band and guardrails) (`src/farmbench/tools/registry/w3-read-tools.ts:351-381`).

## Findings

None at this stage. The population computed by the catalog path is persisted on the stand, so the earlier "population never leaves the catalog" concern no longer reproduces.

## Stage verdict

**Pass.**
