# pumpkin - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog and discovery
All gates pass. `CROP_IDS` includes `pumpkin`; `pollination_effect: strong`;
`CONTRACT_GATED_CROPS` (alias of `CONTRACT_DISCOUNTED_CROPS`) and
`CONTRACT_SALE_STRICT_CROPS` include it (`src/farmbench/engine/timing-curves.ts`).
Finding PU-01 (Low): provenance estimate/low.

## Stage 2 - Site and soil
All gates pass. `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`,
`src/farmbench/engine/soil.ts#phQualityFactor`, `#isTrafficable`;
rotation interval 2 (`src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`).

## Stage 3 - Nutrition
Gates: E/R/X/F/O/S pass; P partial. 100 lb/ac reference; uptake/export at
`src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`,
`#settleCropNutrientsAtHarvest`; `#nitrogenFruitSetFactor` interacts with fruit set.

| Claim | Source symbol | Class |
|---|---|---|
| No pumpkin Ky entry | `src/farmbench/engine/yield.ts#WATER_STRESS_KY` (absence) | source-verified |
| Fallback Ky path | `src/farmbench/engine/yield.ts#kyForCropStage` | source-verified |
| Uptake baseline exceeds the catalog ceiling mass | `src/farmbench/engine/nutrient-demand.ts#cropUptakeBaseline` | source-verified |

Finding PU-02 (Medium): drought stress uses a generic fallback rather than a
pumpkin-specific stage curve. Finding PU-03 (Low): reconcile the baseline with
the 25,000 lb/ac ceiling.

## Stage 4 - Weather, pollination and climate
All gates pass. Strong pollination sensitivity reaches harvest through
`src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor` and
`src/farmbench/engine/crop-completion-harvest.ts`;
`src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor`;
`src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`.

## Stage 5 - Management practices
All gates pass. `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR`
binds hand-picking capacity; `src/farmbench/engine/crop-completion.ts` stand
handling. Finding PU-04 (Medium): 0.85 stand does not reach yield.

## Stage 6 - Planting calendar
All gates pass. `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`;
12 C gate; non-RMA day 160 (`#NON_RMA_FINAL_PLANTING_DAYS`).

## Stage 7 - Growth and monitoring
All gates pass. `src/farmbench/engine/phenology.ts#advanceCropStandTick`,
`#stageForStandGdd`, `#dailyQualityProduct`.

## Stage 8 - Harvest timing
All gates pass. `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`;
produce handling at `src/farmbench/engine/crop-quality.ts#produceHoldingLoss`;
frost gate `src/farmbench/engine/weather.ts#frostHarvestGate`.

## Stage 9 - Harvest execution and grading
All gates pass. Hand harvest bills crew/hours/cash; the lot persists integer pounds
and grade. No combine header requirement applies to the hand path.

## Stage 10 - Sale economics
All gates pass. `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
`#GRADE_DISCOUNTS`; contract gate `src/farmbench/engine/timing-curves.ts#contractSettlementMode`,
`#CONTRACT_FALLBACK_FACTOR` 0.8.

## Stage 11 - Storage / cool holding
All gates pass. `src/farmbench/engine/crop-quality.ts#produceHoldingLoss` prices
the holding window and chilling injury below 10 C; grain `siloHeatingRisk` does
not apply to a produce lot.

## Stage 12 - Unsellable output
All gates pass. `src/farmbench/engine/market-sale-paths.ts#refusedSaleDisposal`,
`src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`,
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage 13 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed pumpkin run executed;
economics not established. The 25,000 lb x 4c illustration is a paper gross.
