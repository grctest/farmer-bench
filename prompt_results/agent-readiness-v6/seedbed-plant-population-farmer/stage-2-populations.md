# Stage 2 - Populations

Goal: `get_seed_population_guide`, then `plant_field` with seed units and optional target population; catalog seed-rate units, population-factor capping, out-of-band warnings, seed inventory availability and seed-cost math.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Guide entry | `src/farmbench/tools/registry/w3-read-tools.ts#get_seed_population_guide` (`:351-380`): phase `*`, readOnly, catalog bands, planted/final-stand counts | source-verified |
| Seed-rate units | `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` converts lb/ac or bu/ac to seeds/ac with per-crop metadata; `null` when metadata is absent and the crop loader asserts populations at load | source-verified |
| Population factor | `createPlantingWorkOrder` computes `populationFactor` from seed units over catalog rate x acres and validates it against the order (`src/farmbench/engine/crop-completion.ts:770-790`); plantingSeedbedFactor caps the effect at `1 + SEEDEBED_ESTABLISHMENT_BONUS_PCT` (`src/farmbench/engine/crop-interventions.ts:119-122`) | source-verified |
| Out-of-band refusal | `createZonedPlantingWorkOrder` rejects below 20% of target (`src/farmbench/engine/crop-zones.ts#validateZonePlant`) | source-verified |
| Target population | read only from the caller (`registry-work-order-planting.ts:963-996`); stamped on the stand only if supplied (`crop-completion.ts:1118-1123`) | source-verified |
| Target default | canola only: `typical_final_stand_fraction` -> `seedPopulationForCrop` -> `canolaTargetPlantsPerAcre` (`crop-completion.ts:1004-1008`, `:1118-1123`); other crops get none (F-SP-02) | source-verified |
| Thin-stand alert | requires both `emergedPlantsPerAcre` and `targetPlantsPerAcre` (`src/farmbench/engine/observe-alerts.ts:1239-1248`) | source-verified |
| Seed inventory | `requireSeedInventoryForPlantOrder` (`src/farmbench/engine/input-market.ts`): variety/lot/unit match; shortage leaves the order queued with `order_input` recovery | source-verified |
| Seed cost | catalog rate x acreage, variety premium, then charged on bind (stage 4) | source-verified |

## Trace

Guide -> catalog bands. `plant_field` -> `createPlantingWorkOrder` -> seed-rate unit conversion -> `populationFactor` -> effectData -> stand. `targetPopulationPerAcre` reaches `createCropStand` only as a caller value; without it the emerged count is never stamped, so the alert and replant recommendation cannot fire for non-canola crops.

## Verdict

Partially functional (source-verified). Population math and inventory gates are live; the target-population default is missing for every crop but canola.
