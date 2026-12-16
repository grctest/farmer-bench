# soybean - stage trace

Evidence class: source-verified (no runtime probe). Gates abbreviated
E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog and discovery
All gates pass.

| Claim | Source symbol | Class |
|---|---|---|
| Closed catalog id | `src/farmbench/catalog/schemas.ts#CROP_IDS` | source-verified |
| GDD 1,200, ceiling 70, 1,150c, 60 lb/bu | `src/farmbench/catalog/data/crops/soybean.json`; `src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS` | source-verified |
| 140,000 seeds/ac | `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | source-verified |
| Pollination/storage flags | `soybean.json` flags; `src/farmbench/engine/bees.ts#pollinationFactor` | source-verified |

Finding SB-01 (Low): provenance is estimate/low.

## Stage 2 - Site and soil
All gates pass. Soil class/pH/trafficability read at
`src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`,
`src/farmbench/engine/soil.ts#phQualityFactor`, `#isTrafficable`.

| Claim | Source symbol | Class |
|---|---|---|
| Rotation memory prizes a legume predecessor | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` | source-verified |
| +quality successor eligibility excludes canola only | `src/farmbench/engine/crop-quality.ts#rotationQualityCreditEligibleSuccessor` | source-verified |

Finding SB-02 (Low): the prompt documents a "+2%" legume rotation bonus, while
`refinedRotationQualityFactor` applies a `-0.05` offset (a 5% improvement) before
clamping to 0.72-1.05. Reconcile the documented magnitude with the implemented term.

## Stage 3 - Nutrition and legume credit
All gates pass.

| Claim | Source symbol | Class |
|---|---|---|
| 30 lb/ac reference, 40 lb/ac credit | `soybean.json`; `src/farmbench/engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC` | source-verified |
| Credit is banked at harvest | `src/farmbench/engine/crop-completion-harvest.ts` (`legumeNCreditForCrop`) | source-verified |
| Zone commit uses the same credit | `src/farmbench/engine/crop-zone-commit.ts` | source-verified |
| Fixation fraction reduces demand | `src/farmbench/engine/nutrient-demand.ts#cropNitrogenFixationFraction` | source-verified |
| Export capped by pool | `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | source-verified |

## Stage 4 - Weather and climate
All gates pass.

| Claim | Source symbol | Class |
|---|---|---|
| Stage Ky 0.85/0.5/1.1 | `src/farmbench/engine/yield.ts#WATER_STRESS_KY` | source-verified |
| Calibrated drydown/EMC | `src/farmbench/engine/calibrated-weather.ts#soybeanEmcMoisturePct` | source-verified |
| Crusting/replant, heat, hail, frost | `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`, `#floweringHeatYieldFactor`; `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` | source-verified |

## Stage 5 - Management practices
Gates: E/R/X/F/O/S pass; P partial.

| Claim | Source symbol | Class |
|---|---|---|
| Planter population error prices stand | `src/farmbench/engine/calibration.ts#planterSeedErrorPct` | source-verified |
| Final stand fraction applied to yield? **No** | `src/farmbench/engine/crop-completion.ts` (`finalStandFraction` only for canola) | source-verified |

Finding SB-03 (Medium): the catalog's 0.875 final-stand fraction for soybean is
validated for the population band but never multiplies the yield population
factor, so realised yield can exceed the documented stand haircut.

## Stage 6 - Planting calendar
All gates pass. `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.soybean`
(optimum 148, 0.003/0.007), soil gate 10 C, `#FINAL_PLANTING_VOID_FACTOR` 0.7,
`#CALIBRATED_PLANTING_WINDOWS`.

## Stage 7 - Growth and monitoring
All gates pass. `src/farmbench/engine/phenology.ts#advanceCropStandTick`,
`#stageForStandGdd`, `#dailyQualityProduct`; `advanceStandDayWithClimate` is
test-only in current source.

## Stage 8 - Harvest timing
All gates pass.

| Claim | Source symbol | Class |
|---|---|---|
| 0.5 bu/ac shatter rule | `src/farmbench/engine/calibrated-weather.ts#soybeanShatterBushelsPerAcre` | source-verified |
| Standing shatter survives a never-harvested stand | `src/farmbench/engine/timing-curves.ts#standingShatterPct` | source-verified |
| Moisture dock and loss coupling | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` | source-verified |

## Stage 9 - Harvest execution and grading
All gates pass. `src/farmbench/engine/harvest.ts#harvestToInventory`,
`#combineLossFromSettings`; header scope via
`src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`.

## Stage 10 - Sale economics
All gates pass. `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
`src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`,
`src/farmbench/engine/elevator.ts#buildSettlementTicket`.

## Stage 11 - Storage
All gates pass. `src/farmbench/engine/drying.ts#safeStorageMoisture`,
`#mycotoxinRiskIndex`; `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`,
`#binMixingSpoilageShare`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`.

## Stage 12 - Unsellable output
All gates pass. `src/farmbench/engine/market-sale-paths.ts#refusedSaleDisposal`,
`src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`,
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage 13 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed soybean run executed;
economic viability not established.
