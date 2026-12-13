# Verification - flower seed and plugs

## Fixed evidence setup

- Seed **42**, current ruleset (`realism_v1`), opening scenario **standard diversified farm**, horizon **365 days**.
- Runtime **not re-probed**: no dispatcher probe, no test suite, no check chain, no live model provider (no operator authorization in this batch).

## Verified (source-verified)

- `CROP_IDS` admits `cut_flowers` and `sunflower_flowers`, with `FLOWER_CROP_IDS` (`src/farmbench/catalog/schemas.ts:59-68`).
- Flower crop rows exist and load with seed populations asserted (`src/farmbench/catalog/crops.ts:110`).
- Four distinct SKUs exist: `seed-cut_flowers`, `seed-sunflower_flowers`, `plug-cut_flowers`, `plug-sunflower_flowers` (`src/farmbench/catalog/data/products/seed.json:246-306`).
- Population bands: `cut_flowers` 30k-80k, `sunflower_flowers` 12k-35k (`src/farmbench/catalog/seed-populations.ts:168-175`).
- `isSeedProductId` excludes `plug-*` (`src/farmbench/engine/input-market.ts:516-522`).
- `seedProductIdForCrop` is `seed-${cropId}` and the plant gate matches only that id (`input-market.ts:1371-1390`; `src/farmbench/tools/registry-work-order-planting.ts:1137-1150`, `1552-1555`).
- Ordering prices, stocks, deposits, lead and delivery are live (`input-market.ts:661-846`, `1026-1132`).
- The lot id is unique and the in-transit balance reconciles (`input-market.ts:812-813`, `1097-1144`).
- Cancellation refunds without minting inventory; the seed fee keys on `isSeedProductId` (`input-market.ts:395-475`).
- The stand receives `populationFactor`, but a catalog `targetPlantsPerAcre` only for canola or a caller value (`src/farmbench/engine/crop-completion.ts:1029-1032`, `1100-1121`).
- Seed expense posts once and uses inventory value (`src/farmbench/tools/registry-work-order-planting.ts:1655-1684`).
- Saved seed at 0.3 applies to any seed category with no crop guard (`input-market.ts:303`, `824-828`; `src/farmbench/tools/registry/inputs.ts:269-364`).

## Not verified

- Any runtime plant of a flower crop or plug.
- Profitability or second-season repeatability.
- Whether the plug rows are intended to be removed (no design doc says so).

## Queries used

- `grep` over `src/farmbench` for: `cut_flowers`, `sunflower_flowers`, `plug-`, `isSeedProductId`, `seedProductIdForCrop`, `requireSeedInventoryForPlantOrder`, `seedPopulationForCrop`, `seedRateSeedsPerAcre`, `createCropStand`, `SAVED_SEED_PRICE_SHARE`, `cancelInputOrder`, `waterStressCropIdFor`, `assertSeedPopulations`.
- Direct reads of `schemas.ts`, `seed-populations.ts`, `economics.ts`, `input-market.ts`, `crop-completion.ts`, `phenology.ts`, `registry-work-order-planting.ts`, `transplants.ts`, `seed.json`, `varieties.json`, `cut_flowers.json`, `yield.ts`.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | FLW-01..FLW-04 and the provenance half of FLW-05 |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

FLW-05's economic claim is **needs-runtime**. The prompt's "current source has no flower SKUs" premise is **stale**: the SKUs and population bands exist in the current tree (source-verified). Prior audit note F-03 (population has no persisted stand consumer) remains partly open as FLW-02.
