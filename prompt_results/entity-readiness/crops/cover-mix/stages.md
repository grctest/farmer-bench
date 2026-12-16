# cover_mix - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog and discovery
All gates pass. `CROP_IDS` includes `cover_mix`; interseed allowed; null yield and
price; 38 lb/ac N credit and 5,000c/ac service credit in the row.

| Claim | Source symbol | Class |
|---|---|---|
| Three species seed rows | `src/farmbench/catalog/data/crops/cover_mix.json` | source-verified |
| 0.6 stand, null fs25 rate | same row | source-verified |

Finding CM-01 (Low): provenance estimate/low.

## Stage 2 - Site and soil
All gates pass. Soil/pH/trafficability at `soil-grading.ts`, `soil.ts`; rotation
interval 0 (`crop-quality.ts#ROTATION_INTERVAL_YEARS`).

## Stage 3 - Nutrition
All gates pass. `src/farmbench/engine/soil.ts#coverCropNitrogenCredit` banks the
catalog credit on termination; P/K uptake at
`src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`.

## Stage 4 - Weather and climate
All gates pass. GDD 0/25/750; `src/farmbench/engine/yield.ts#WATER_STRESS_KY`
fallback; crusting/kill through the shared paths.

## Stage 5 - Management practices
All gates pass. `plant_intercrop`/`graze_cover_crop`/`terminate_intercrop` are real
handlers (`src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`;
`src/farmbench/engine/intercropping.ts`).

## Stage 6 - Planting calendar
All gates pass. `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`;
0 C base; window Sep 1-Oct 5 in the row.

## Stage 7 - Growth and monitoring
All gates pass. `src/farmbench/engine/phenology.ts#advanceCropStandTick`,
`#stageForStandGdd`.

## Stage 8 - Termination timing
All gates pass. Minimum termination age (30 days) and residue rules at
`src/farmbench/engine/intercropping.ts#terminateIntercrop`.

## Stage 9 - Termination execution / "grading"
All gates pass. No combine/test weight/grade is required; termination deposits
biomass/residue. `src/farmbench/engine/harvest.ts#harvestToInventory` refuses cover
crops (no saleable lot).

## Stage 10 - Service economics
All gates pass.

| Claim | Source symbol | Class |
|---|---|---|
| Service credit read once per field-year | `src/farmbench/engine/scoring.ts#soilServiceCreditCents` | source-verified |
| No sale path for a null-price lot | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| N credit to the following crop | `src/farmbench/engine/soil.ts#coverCropNitrogenCredit` | source-verified |

## Stage 11 - Storage / residue
All gates pass. No grain bin path: `harvestToInventory` refuses cover crops;
residue fate settles through `src/farmbench/engine/soil.ts#residueFateCreditForBiomass`
when supplied.

## Stage 12 - Unsellable by design
All gates pass. `src/farmbench/engine/state/invariants.ts#assertStateInvariants`;
contract fallback never applies to a null-price crop.

## Stage 13 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed cover-mix run executed; the
service-credit value is not a market measure.
