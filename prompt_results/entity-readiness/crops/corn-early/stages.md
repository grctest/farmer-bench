# corn_early - stage trace

Evidence class for every row: source-verified (no runtime probe). Gate results are
compressed to `E/R/X/F/O/S/P` = Exposed / Reachable / Executed / Effective /
Observable / Settled / Repeatable.

## Stage 1 - Identity, catalog and discovery
Gates: E pass, R pass, X pass, F pass, O pass, S pass, P pass.

| Claim | Source symbol | Class |
|---|---|---|
| `corn_early` is a closed catalog id | `src/farmbench/catalog/schemas.ts#CROP_IDS` | source-verified |
| Own row, GDD 1,250, ceiling 195 | `src/farmbench/catalog/data/crops/corn_early.json` | source-verified |
| Ky alias only where correct | `src/farmbench/engine/yield.ts#waterStressCropIdFor` | source-verified |
| Distinct early SKU 92 RM / 0.96 / 0.55 | `src/farmbench/engine/varieties.ts#VARIETIES` | source-verified |
| `ip_corn` blocks the early hybrid on the seed SKU | `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` | source-verified |

Finding CE-01 (Low): catalog provenance is estimate/low.

## Stage 2 - Site and soil
Gates: all pass.

| Claim | Source symbol | Class |
|---|---|---|
| Rotation interval 1, continuous-corn ladder | `src/farmbench/engine/yield.ts#continuousCornYieldFactor` | source-verified |
| Mulch bonus includes corn_early | `src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS` | source-verified |
| Soil class and pH factors | `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`, `src/farmbench/engine/soil.ts#phQualityFactor` | source-verified |

## Stage 3 - Nutrition
Gates: E pass, R pass, X pass, F pass, O pass, S pass, P partial.

| Claim | Source symbol | Class |
|---|---|---|
| 150 lb/ac reference, no auto credit | `corn_early.json`; `src/farmbench/engine/nutrient-demand.ts#cropUptakeBaseline` | source-verified |
| Uptake/export move N/P/K | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest` | source-verified |
| Baseline is a corn reference, not the 195 ceiling | `src/farmbench/engine/nutrient-demand.ts#cropUptakeBaseline` | source-verified |

Finding CE-04b (Low): the 1,250-GDD/195 bu ceiling does not scale the inherited corn
uptake baseline.

## Stage 4 - Weather and climate
Gates: all pass.

| Claim | Source symbol | Class |
|---|---|---|
| Stage Ky from corn alias | `src/farmbench/engine/yield.ts#WATER_STRESS_KY` | source-verified |
| Flowering heat, hail, frost | `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor`, `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` | source-verified |
| Celsius GDD only | `src/farmbench/core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY` | source-verified |

## Stage 5 - Management practices
Gates: all pass.

| Claim | Source symbol | Class |
|---|---|---|
| Seed population/stand from the row | `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | source-verified |
| Calibration penalties | `src/farmbench/engine/calibration.ts#planterSeedErrorPct` | source-verified |
| Blocked work carries an activation path | `src/farmbench/tools/work-order-planning.ts#withActivationView` | source-verified |

## Stage 6 - Planting calendar
Gates: E pass, R pass, X pass, F pass, O pass, S partial, P pass.

| Claim | Source symbol | Class |
|---|---|---|
| Own slope (optimum 115, late 0.012) | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` | source-verified (CE-02 resolved) |
| Own calibrated window 105-125 | `src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS` | source-verified |
| Provisional RMA profile day 155 | `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` | source-verified |
| No non-RMA entry | `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS` | source-verified |

Finding CE-03 (Medium): the prompt documents `corn_early` final planting as non-RMA
day 155, and no catalogue field carries it, yet `RMA_CROP_PROFILES.corn_early`
supplies RMA prices, APH 187.2, prevented-planting 0.55 and day 155. Insurance
therefore treats it as RMA-covered. Fix: either add it to
`NON_RMA_FINAL_PLANTING_DAYS` and exclude it from `RMA_CROP_PROFILES`, or correct
the documented claim. Positive regression: `finalPlantingDayForCrop('corn_early')`
equals the documented authority. Negative: a prevented-planting claim cannot be
filed for a non-RMA crop.

## Stage 7 - Growth and monitoring
Gates: all pass. Stage progress uses `src/farmbench/engine/phenology.ts#advanceCropStandTick`
and `#stageForStandGdd`; the prompt-named `advanceStandDayWithClimate` is test-only
(source-verified).

## Stage 8 - Harvest timing
Gates: all pass.

| Claim | Source symbol | Class |
|---|---|---|
| Inherited corn grain-handling profile | `src/farmbench/engine/drying.ts#grainHandlingCropIdFor` | source-resolved via prompt note; not re-read at profile level |
| Moisture, shatter, lodging priced | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`, `src/farmbench/engine/timing-curves.ts#shatterLossFactor`, `src/farmbench/engine/yield.ts#lodgingStressFactor` | source-verified |

## Stage 9 - Harvest execution and grading
Gates: all pass. Header `corn_header_8row` scope includes `corn_early`
(`src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`);
lot mint and combine loss at `src/farmbench/engine/harvest.ts#harvestToInventory`,
`#combineLossFromSettings`.

## Stage 10 - Sale economics
Gates: all pass. Same settled-truth path as corn:
`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; spot 460c/bu;
IP spread aliased from corn through `specialtyCropEconomicsBand`.

## Stage 11 - Storage
Gates: all pass. Corn grain-handling profile; Night shrink/heating/mixing at
`src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`, `#binMixingSpoilageShare`,
`src/farmbench/engine/drying.ts#mycotoxinRiskIndex`.

## Stage 12 - Unsellable output
Gates: all pass. `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`
(0.8), `src/farmbench/engine/market-sale-paths.ts#refusedSaleDisposal`,
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage 13 - Profit, invariants, repeatability
Gates: E/R/X/F/O/S pass; P not verified. No fixed-seed corn_early run was executed.
Economics not established; do not infer from the scripted reference.
