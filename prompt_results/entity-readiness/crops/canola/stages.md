# canola - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog and discovery
All gates pass. `CROP_IDS` includes `canola`; 5.5 lb/ac seed in `canola.json`;
`src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` converts lb/ac to
seeds. Finding CN-01 (Low): provenance estimate/low.

## Stage 2 - Site and soil
All gates pass. Soil class/pH/trafficability at `soil-grading.ts#soilClassYieldMultiplier`,
`soil.ts#phQualityFactor`, `#isTrafficable`; rotation interval 2
(`crop-quality.ts#ROTATION_INTERVAL_YEARS`).

## Stage 3 - Nutrition
All gates pass.

| Claim | Source symbol | Class |
|---|---|---|
| No legume N credit for canola | `src/farmbench/engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC` (no key) | source-verified |
| No +quality legume bonus for canola | `src/farmbench/engine/crop-quality.ts#LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS` | source-verified |
| 80 lb/ac reference | `canola.json` | source-verified |
| Uptake/export move N/P/K | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest` | source-verified |

## Stage 4 - Weather, pollination and climate
All gates pass. `fs25_boosted` sensitivity mapped in `src/farmbench/engine/bees.ts`;
`canonicalPollinationFactor` reaches harvest; Ky 0.95 overall / 1.2 flowering at
`src/farmbench/engine/yield.ts#WATER_STRESS_KY`.

## Stage 5 - Management practices
All gates pass.

| Claim | Source symbol | Class |
|---|---|---|
| 0.65 stand applied to yield | `src/farmbench/engine/crop-completion.ts` (CAN-05 branch) | source-verified |
| Canola target population published for replant | same file (`canolaTargetPlantsPerAcre`) | source-verified |

## Stage 6 - Planting calendar
All gates pass. `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`;
5 C gate; non-RMA day 140 (`#NON_RMA_FINAL_PLANTING_DAYS`).

## Stage 7 - Growth and monitoring
All gates pass. `src/farmbench/engine/phenology.ts#advanceCropStandTick`,
`#stageForStandGdd`, `#dailyQualityProduct`.

## Stage 8 - Harvest timing
All gates pass. `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`,
`#moistureCoupledHarvestLossPct`; `src/farmbench/engine/crop-quality.ts#canolaShatterPct`
for bounded late pod shatter.

## Stage 9 - Harvest execution and grading
All gates pass. `src/farmbench/engine/harvest.ts#harvestToInventory`,
`#combineLossFromSettings`; 50 lb/bu test weight from
`src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS`.

## Stage 10 - Sale economics
All gates pass. `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
`src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`,
`src/farmbench/engine/elevator.ts#buildSettlementTicket`.

## Stage 11 - Storage
All gates pass. `src/farmbench/engine/drying.ts#safeStorageMoisture`,
`#mycotoxinRiskIndex`; `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`,
`#binMixingSpoilageShare`.

## Stage 12 - Unsellable output
All gates pass. `src/farmbench/engine/market-sale-paths.ts#refusedSaleDisposal`,
`src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`,
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage 13 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed canola run executed;
economics not established.
