# winter_wheat - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog and discovery
All gates pass. `src/farmbench/catalog/schemas.ts#CROP_IDS`;
`src/farmbench/catalog/data/crops/winter_wheat.json` (only crop with
`vernalization_included: true`); `year_offset: 1` is discoverable in the harvest
block. Finding WW-05 (Low): provenance estimate/low.

## Stage 2 - Site and soil
All gates pass. `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`,
`src/farmbench/engine/soil.ts#phQualityFactor`, `#isTrafficable`,
`src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS`,
`src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`.

## Stage 3 - Nutrition
All gates pass. 90 lb/ac reference (`winter_wheat.json`); uptake and export at
`src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`,
`#settleCropNutrientsAtHarvest`; split/stage credit at
`src/farmbench/engine/nutrient-timing.ts#splitNitrogenEfficacy`.

## Stage 4 - Weather, vernalization and climate
All gates pass.

| Claim | Source symbol | Class |
|---|---|---|
| 600 chilling hours required before flowering | `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | source-verified |
| Stage gate returns vegetative until satisfied | `src/farmbench/engine/phenology.ts#stageForStandGdd` (same module) | source-verified |
| Small-grain Ky 1.0 overall, 1.3 boot-anthesis | `src/farmbench/engine/yield.ts#WATER_STRESS_KY` | source-verified |
| Celsius GDD only | `src/farmbench/core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY` | source-verified |

## Stage 5 - Management practices
All gates pass. Shared planting/spray/till handlers;
`src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` refuses
till on a no-till field.

## Stage 6 - Planting calendar
Gates: E/R/X/F/O/S pass; P partial.

| Claim | Source symbol | Class |
|---|---|---|
| Autumn window and slopes | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` | source-verified |
| Final planting day 290 | `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS` | source-verified |
| Planting-to-harvest span crosses day 365 | `run-config.ts#HARVEST_HORIZON_REQUIREMENTS` | source-verified |

Finding WW-01 (Critical): a 365-day attempt cannot reach the `year_offset: 1`
harvest, so the scored loop can never complete a winter-wheat cycle. The engine is
honest about it (refusal names the 730-day requirement), but the entity is not
completable in the benchmark horizon.

## Stage 7 - Growth and monitoring
All gates pass within the year; `src/farmbench/engine/phenology.ts#advanceCropStandTick`,
`#stageForStandGdd`, `#dailyQualityProduct`.

## Stage 8 - Harvest timing
Gate: R fails in 365 days (harvest window at absolute days > 365).

| Claim | Source symbol | Class |
|---|---|---|
| Harvest requires 730-day horizon | `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays` | source-verified |
| Refusal text names the reason | `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop` caller | source-verified |
| Moisture/shatter/sprout measured | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`, `src/farmbench/engine/timing-curves.ts#shatterLossFactor` | source-verified |

Finding WW-02 (High): the whole-field harvest-window end is stored without the year
offset, so a same-year window comparison can disagree with the cross-year gate.
Fix: apply `year_offset` to the end ordinal in `registry-work-order-harvest.ts`.

## Stage 9 - Harvest execution and grading
Not reachable in 365 days (WW-01). Header/combine/lot-mint code exists
(`src/farmbench/engine/harvest.ts#harvestToInventory`), and the straw-byproduct path is
the same harvest settlement; no straw lot can be minted without the harvest.

## Stage 10 - Sale economics
Not reachable in 365 days (WW-01). Pricing authorities:
`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
`src/farmbench/engine/elevator.ts#buildSettlementTicket`.

## Stage 11 - Storage
Not reachable in 365 days (WW-01). Storage authorities:
`src/farmbench/engine/drying.ts#safeStorageMoisture`, `#mycotoxinRiskIndex`,
`src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`.

## Stage 12 - Unsellable output
All gates pass: `src/farmbench/engine/market-sale-paths.ts#refusedSaleDisposal`,
`src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`,
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`. A failed
un-vernalised stand never mints a grain or straw lot.

## Stage 13 - Profit and repeatability
Gates E/R/X/F/O/S pass only for the autumn half; P not verified. No fixed-seed run
was executed; a 365-day winter-wheat year cannot settle revenue.
