# sorghum - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog and discovery
All gates pass. `CROP_IDS` includes `sorghum`; `sorghum.json` carries 10/38/1,300,
70,000 seeds/ac, 110 bu/ac, 450c/bu.

| Claim | Source symbol | Class |
|---|---|---|
| Explicit shallow Ky | `src/farmbench/engine/yield.ts#WATER_STRESS_KY` | source-verified |
| Ky selected for sorghum | `src/farmbench/engine/yield.ts#waterStressCropIdFor` | source-verified |
| Flatter than corn | same table: sorghum 0.65 vs corn 1.3 overall / 1.5 VT-R1 | source-verified |

Finding SG-01 (Low): provenance estimate/low.

## Stage 2 - Site and soil
All gates pass. `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`,
`src/farmbench/engine/soil.ts#phQualityFactor`, `#isTrafficable`,
`src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS`.

## Stage 3 - Nutrition
All gates pass. 100 lb/ac reference; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`,
`#settleCropNutrientsAtHarvest`; 56 lb/bu export through
`src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS`. Finding SG-02 (Low): the
uptake baseline references 120 bu/ac while the ceiling is 110.

## Stage 4 - Weather and climate
All gates pass.

| Claim | Source symbol | Class |
|---|---|---|
| 38 C upper ceiling | `sorghum.json` gdd block; `src/farmbench/engine/phenology.ts#gddForDay` | source-verified |
| Heat losses still apply above the crop's tolerance | `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` | source-verified |
| Frost/hail/drown kill | `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` | source-verified |

## Stage 5 - Management practices
Gates: E/R/X/F/O/S pass; P partial. 0.85 final-stand fraction does not multiply
yield (`src/farmbench/engine/crop-completion.ts`, canola-only). Finding SG-03
(Medium).

## Stage 6 - Planting calendar
All gates pass. `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`;
10 C gate; non-RMA final day 170
(`src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS`);
`#FINAL_PLANTING_VOID_FACTOR` 0.7.

## Stage 7 - Growth and monitoring
All gates pass. `src/farmbench/engine/phenology.ts#advanceCropStandTick`,
`#stageForStandGdd`, `#dailyQualityProduct`.

## Stage 8 - Harvest timing
All gates pass. `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`,
`#moistureCoupledHarvestLossPct`; `src/farmbench/engine/harvest.ts#moistureDiscountCents`;
`src/farmbench/engine/timing-curves.ts#shatterLossFactor`.

## Stage 9 - Harvest execution and grading
All gates pass. `src/farmbench/engine/harvest.ts#harvestToInventory`,
`#combineLossFromSettings`; header scope for sorghum in
`src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`.

## Stage 10 - Sale economics
Gates: E/R/X/F/O/S pass; P partial.

| Claim | Source symbol | Class |
|---|---|---|
| Settled-truth pricing | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Only `spot_elevator` lists sorghum | `src/farmbench/catalog/data/markets/markets.json` | source-verified |
| 450c reference is sorghum's own | `sorghum.json` base_price | source-verified |

Finding SG-04 (Medium): the prompt names co-op, CSA and food-hub outlets, but the
catalog lists sorghum only under `spot_elevator`.

## Stage 11 - Storage
All gates pass. `src/farmbench/engine/drying.ts#safeStorageMoisture`,
`#mycotoxinRiskIndex`; `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`,
`#binMixingSpoilageShare`.

## Stage 12 - Unsellable output
All gates pass. `src/farmbench/engine/market-sale-paths.ts#refusedSaleDisposal`,
`src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`,
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage 13 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed sorghum run executed;
economics not established. The drought-hedge comparison against corn is a
structural property of the Ky table, not a measured economic result.
