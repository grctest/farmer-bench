# sunflower - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog and discovery
All gates pass. `CROP_IDS` includes `sunflower`; the row is pound-denominated
(`yield_ceiling.unit: lb/ac`, `base_price.unit: lb`); oilseed vs ornamental
`sunflower_flowers` are distinct ids.

| Claim | Source symbol | Class |
|---|---|---|
| Closed id set includes both sunflower ids | `src/farmbench/catalog/schemas.ts#CROP_IDS`, `#FLOWER_CROP_IDS` | source-verified |
| Flower id is not the oilseed | `src/farmbench/engine/flower-contract.ts#isFlowerCropId` | source-verified |

Finding SF-01 (Low): provenance estimate/low.

## Stage 2 - Site and soil
All gates pass.

| Claim | Source symbol | Class |
|---|---|---|
| Shared Sclerotinia host group | `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` | source-verified |
| Rotation interval 2 | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` | source-verified |
| Soil/pH/trafficability | `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`, `src/farmbench/engine/soil.ts#phQualityFactor`, `#isTrafficable` | source-verified |

## Stage 3 - Nutrition
Gates: E/R/X/F/O/S pass; P partial. 50 lb/ac reference; uptake and export at
`src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`,
`#settleCropNutrientsAtHarvest`. Finding SF-02 (Low): the uptake baseline
references 2,500 lb/ac while the ceiling is 2,200.

## Stage 4 - Weather, pollination and climate
All gates pass.

| Claim | Source symbol | Class |
|---|---|---|
| fs25_boosted sensitivity is mapped | `src/farmbench/engine/bees.ts` (`sunflower` entry) | source-verified |
| Pollination factor reaches harvest value | `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`; `src/farmbench/engine/crop-completion-harvest.ts` | source-verified |
| Ky 0.85 overall / 1.15 flowering | `src/farmbench/engine/yield.ts#WATER_STRESS_KY` | source-verified |

## Stage 5 - Management practices
Gates: E/R/X/F/O/S pass; P partial. Finding SF-03 (Medium): the 0.9 final-stand
fraction is not applied to yield (`src/farmbench/engine/crop-completion.ts`).

## Stage 6 - Planting calendar
All gates pass. `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`;
6.7 C gate; non-RMA day 165
(`src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS`).

## Stage 7 - Growth and monitoring
All gates pass. `src/farmbench/engine/phenology.ts#advanceCropStandTick`,
`#stageForStandGdd`, `#dailyQualityProduct`.

## Stage 8 - Harvest timing
All gates pass. `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`,
`#moistureCoupledHarvestLossPct`; shatter/bird damage at
`src/farmbench/engine/wildlife.ts#birdDamagePctForExposure`.

## Stage 9 - Harvest execution and grading
All gates pass. `src/farmbench/engine/harvest.ts#harvestToInventory`,
`#combineLossFromSettings`; header scope for sunflower.

## Stage 10 - Sale economics
All gates pass. `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
`src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`,
`src/farmbench/engine/elevator.ts#buildSettlementTicket`. Pound lots settle as
pounds x cents; `src/farmbench/engine/markets.ts#marketPriceUnit` resolves the unit
once so a bushel quote cannot be read for a pound crop.

## Stage 11 - Storage
All gates pass. `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`
(oilseed self-heating), `#binMixingSpoilageShare`;
`src/farmbench/engine/drying.ts#mycotoxinRiskIndex`.

## Stage 12 - Unsellable output
All gates pass. `src/farmbench/engine/market-sale-paths.ts#refusedSaleDisposal`,
`src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`,
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage 13 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed sunflower run executed;
economics not established.
