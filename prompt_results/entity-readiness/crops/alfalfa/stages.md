# alfalfa - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog and discovery
All gates pass. `CROP_IDS` includes `alfalfa`; per-cut GDD and null N fields in
`alfalfa.json`; 4 harvest months. Finding AF-01 (Low): provenance estimate/low.

## Stage 2 - Site and soil
All gates pass. Soil/pH/trafficability at `soil-grading.ts`, `soil.ts`; rotation
interval 3 and +quality bonus for a following crop via
`src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`.

## Stage 3 - Nutrition
All gates pass. No N bill or credit is invented (null reference/credit);
P/K uptake at `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`,
`#settleCropNutrientsAtHarvest`; lime at `src/farmbench/engine/soil.ts#applyLime`.

## Stage 4 - Weather and climate
All gates pass. Ky 1.1 at `src/farmbench/engine/yield.ts#WATER_STRESS_KY`;
crusting/heat/kill at `timing-curves.ts`, `crop-kill-gates.ts`; rain on curing hay
feeds quality through `alfalfaForageQuality` rain penalty.

## Stage 5 - Management practices
Gates: E/R/X/F/O/S pass; P partial. Finding AF-02 (Medium): the 0.5 final-stand
fraction does not reach yield (`src/farmbench/engine/crop-completion.ts`, canola-only).

## Stage 6 - Planting calendar
All gates pass. `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`;
5 C gate; non-RMA day 250 (`#NON_RMA_FINAL_PLANTING_DAYS`).

## Stage 7 - Growth and monitoring
All gates pass.

| Claim | Source symbol | Class |
|---|---|---|
| Establishment factor is live at planting | `src/farmbench/engine/crop-quality.ts#alfalfaEstablishmentFactor` | source-driven (per prompt note) |
| Stand age decays 8%/yr to 0.65 | `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor` | source-verified |
| Age reaches quality at harvest | `src/farmbench/engine/crop-quality.ts#alfalfaForageQuality` | source-verified |

Finding AF-03 (Low): with a 1-year run, the stand-age decay is only reachable in a
multi-year attempt, so its economics are unproven in the 365-day benchmark.

## Stage 8 - Harvest timing
All gates pass. `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`;
`src/farmbench/engine/crop-quality.ts#alfalfaForageQuality` cutting-delay penalty.

## Stage 9 - Harvest execution and grading
All gates pass. `src/farmbench/engine/forage.ts#baleForage`;
`src/farmbench/engine/crop-quality.ts#alfalfaForageQuality` grades each cut.

## Stage 10 - Sale economics
All gates pass. `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
`#GRADE_DISCOUNTS`; forage outlet through the inventory/`hay` lot path.

## Stage 11 - Storage
All gates pass.

| Claim | Source symbol | Class |
|---|---|---|
| Wet baling is refused | `src/farmbench/engine/forage.ts#WET_BALING_SEVERE_MOISTURE_PCT`; refusal `WET_BALING_COMBUSTION_RISK` | source-verified |
| Nightly spontaneous-combustion draw for risky lots | `src/farmbench/engine/forage.ts` (combustion risk loop) | source-verified |
| Storage spoilage bands by storage type | `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE` | source-verified |

## Stage 12 - Unsellable output
All gates pass. `src/farmbench/engine/market-sale-paths.ts#refusedSaleDisposal`,
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`; a rain-damaged
cut earns a lower grade rather than minting cash.

## Stage 13 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed alfalfa run executed; the
6 t x 15,000c reference is a paper gross.
