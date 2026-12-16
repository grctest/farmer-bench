# oats - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog and discovery
All gates pass. `CROP_IDS` includes `oats`; row loads with 2.5 bu/ac;
`src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` converts at
`src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS` (oats 32). Finding OA-01 (Low):
provenance estimate/low.

## Stage 2 - Site and soil
All gates pass. `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`,
`src/farmbench/engine/soil.ts#phQualityFactor`, `#isTrafficable`,
`src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS`.

## Stage 3 - Nutrition
All gates pass. 60 lb/ac reference (`oats.json`); uptake/export at
`src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`,
`#settleCropNutrientsAtHarvest`; test-weight-correct bushel mass through
`src/farmbench/core/units.ts#bushelsToKilograms`.

## Stage 4 - Weather and climate
All gates pass. Small-grain Ky at `src/farmbench/engine/yield.ts#WATER_STRESS_KY`;
`src/farmbench/engine/timing-curves#crustingEmergenceLossFraction`,
`#floweringHeatYieldFactor`; `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`.

## Stage 5 - Management practices
Gates: E/R/X/F/O/S pass; P partial.

| Claim | Source symbol | Class |
|---|---|---|
| Planter population error prices stand | `src/farmbench/engine/calibration.ts#planterSeedErrorPct` | source-verified |
| 0.85 stand does not multiply yield | `src/farmbench/engine/crop-completion.ts` (canola-only `finalStandFraction`) | source-verified |

Finding OA-02 (Medium): the 0.85 final-stand fraction never reaches the oats yield
population factor.

## Stage 6 - Planting calendar
All gates pass. `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.oats`;
4 C gate; `#FINAL_PLANTING_DAYS` (non-RMA 120);
`#FINAL_PLANTING_VOID_FACTOR` 0.7.

## Stage 7 - Growth and monitoring
All gates pass. `src/farmbench/engine/phenology.ts#advanceCropStandTick`,
`#stageForStandGdd`, `#dailyQualityProduct`.

## Stage 8 - Harvest timing
All gates pass. `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`,
`#moistureCoupledHarvestLossPct`; `src/farmbench/engine/harvest.ts#moistureDiscountCents`;
`src/farmbench/engine/timing-curves.ts#shatterLossFactor`. Finding OA-03 (Low): the
harvest window is advisory (`outsideCatalogWindowWarning`), not a gate.

## Stage 9 - Harvest execution and grading
All gates pass. `src/farmbench/engine/harvest.ts#harvestToInventory`,
`#combineLossFromSettings`; straw byproduct minted in
`src/farmbench/engine/crop-completion-harvest.ts` (`straw-bedding` lot). Integer
bushels at 32 lb/bu are persisted on the lot.

## Stage 10 - Sale economics
Gates: E/R/X/F/O pass; S pass; P partial.

| Claim | Source symbol | Class |
|---|---|---|
| Settled-truth pricing | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Only `spot_elevator` and `food_hub` list oats | `src/farmbench/catalog/data/markets/markets.json` | source-verified |
| No co-op or CSA oats outlet | `src/farmbench/catalog/data/markets/markets.json` | source-verified |

Finding OA-04 (Medium): the prompt names co-op and `direct_csa` channels, but the
market catalog lists oats only under `spot_elevator` and `food_hub`; an oats lot
cannot reach the other channels. Fix: add oats to those channel crop lists or
correct the prompt and guide.

## Stage 11 - Storage
All gates pass. `src/farmbench/engine/drying.ts#safeStorageMoisture`,
`#mycotoxinRiskIndex`; `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`,
`#binMixingSpoilageShare`; the 32 lb/bu profile drives shrink.

## Stage 12 - Unsellable output
All gates pass. `src/farmbench/engine/market-sale-paths.ts#refusedSaleDisposal`,
`src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`,
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`. A nurse-crop use
that never harvests mints no grain lot.

## Stage 13 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed oats run executed; economics
not established.
