# barley - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog and discovery
All gates pass. `CROP_IDS` includes `barley`; 90 lb/ac seed with
`fs25_reference` provenance in `barley.json`; 48 lb/bu from
`src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS`. Finding BA-01 (Low): the
fs25-derived seed rate must not override the canonical population.

## Stage 2 - Site and soil
All gates pass. Soil/pH/trafficability; rotation/pathogen memory via
`src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`;
mulch bonus consumed at harvest.

## Stage 3 - Nutrition
All gates pass.

| Claim | Source symbol | Class |
|---|---|---|
| N drives protein | `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen` | source-verified |
| Split-N staging credited | `src/farmbench/engine/nutrient-timing.ts#splitNitrogenEfficacy` | source-verified |
| Uptake/export | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest` | source-verified |

## Stage 4 - Weather and climate
All gates pass. Small-grain Ky at `src/farmbench/engine/yield.ts#WATER_STRESS_KY`;
Fusarium-favourable humidity feeds disease pressure through
`src/farmbench/engine/pests.ts#diseaseInfectionPressure` and
`#sclerotiniaDiseasePressure`.

## Stage 5 - Management practices
Gates: E/R/X/F/O/S pass; P partial. Finding BA-02 (Medium): 0.85 stand does not
reach yield (`src/farmbench/engine/crop-completion.ts`, canola-only).

## Stage 6 - Planting calendar
All gates pass. `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`;
4 C gate; non-RMA day 125 (`#NON_RMA_FINAL_PLANTING_DAYS`).

## Stage 7 - Growth and monitoring
All gates pass. `src/farmbench/engine/phenology.ts#advanceCropStandTick`,
`#stageForStandGdd`; protein projection is available through
`src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen`.

## Stage 8 - Harvest timing
All gates pass. `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`,
`#moistureCoupledHarvestLossPct`; `src/farmbench/engine/timing-curves.ts#shatterLossFactor`.

## Stage 9 - Harvest execution and grading
Gates: E/R/X/F/O pass; S partial; P pass.

| Claim | Source symbol | Class |
|---|---|---|
| Malting spec gate | `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality` | source-verified |
| DON rejects malting | same function (`MALTING_DON_REJECT_RISK_PCT`) | source-verified |
| Malting moisture read from the lot at the refusal call | `src/farmbench/engine/crop-quality.ts` call site with `moisture ?? 12` | source-verified |

Finding BA-03 (Medium): the malting decision uses the lot's moisture at the
quality check; there is no separate post-drying malting re-check, so a lot judged
wet at harvest can be permanently classed feed even after safe drying. Fix:
re-evaluate `maltingBarleyQuality` after drying, or document that grade is final
at intake. Finding BA-04 (Low): a plan states an 11.5-13.5% malting moisture band
while source only enforces an upper 13.5% limit - reconcile the documents.

## Stage 10 - Sale economics
All gates pass. `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
`#MALTING_PREMIUM_CENTS_PER_BU`, `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`.

## Stage 11 - Storage
All gates pass. `src/farmbench/engine/drying.ts#safeStorageMoisture`,
`#mycotoxinRiskIndex`; `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`,
`#binMixingSpoilageShare`.

## Stage 12 - Unsellable output
All gates pass. `src/farmbench/engine/market-sale-paths.ts#refusedSaleDisposal`,
`src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`,
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage 13 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed barley run executed;
economics not established.
