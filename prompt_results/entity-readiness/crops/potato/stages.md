# potato - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog and discovery
Gates: E pass, R pass, X pass, F partial, O pass, S pass, P pass.

| Claim | Source symbol | Class |
|---|---|---|
| Root/row flags | `src/farmbench/catalog/data/crops/potato.json` | source-verified |
| Contract/specialty membership | `src/farmbench/engine/timing-curves.ts#CONTRACT_GATED_CROPS`; `src/farmbench/catalog/crops.ts#SPECIALTY_CROP_IDS` | source-verified |
| No pollination identity | `potato.json` (`pollination_effect: null`); `src/farmbench/engine/bees.ts` | source-verified |

Finding PT-01 (Low): the documented `pollination_dependent` identity is absent from
the potato row and bee authority. Fix: add it if real, or correct the document.

## Stage 2 - Site and soil
All gates pass. Soil class/pH/trafficability/stone at `soil-grading.ts`, `soil.ts`;
rotation interval 3 and solanaceous pressure at `crop-quality.ts`.

## Stage 3 - Nutrition
All gates pass. 200 lb/ac reference; uptake/export at
`src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`,
`#settleCropNutrientsAtHarvest`.

## Stage 4 - Weather and climate
All gates pass. `src/farmbench/engine/yield.ts#WATER_STRESS_KY` potato entry;
`src/farmbench/engine/crop-quality.ts#potatoBlightPressure`;
`src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`.

## Stage 5 - Management practices
All gates pass. Crop-scoped machines listed in `equipment.json`; harvest scope
enforced by `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`
for harvest/forage (planter scoping remains a lead).

## Stage 6 - Planting calendar
All gates pass. `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`;
7.2 C gate; non-RMA day 140 (`#NON_RMA_FINAL_PLANTING_DAYS`).

## Stage 7 - Growth and monitoring
All gates pass. `src/farmbench/engine/phenology.ts#advanceCropStandTick`,
`#stageForStandGdd`; blight pressure observable.

## Stage 8 - Harvest timing
All gates pass. `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`;
frost gate `src/farmbench/engine/weather.ts#frostHarvestGate`.

## Stage 9 - Harvest execution and grading
Gates: E/R/X/F/O pass; S partial; P pass.

| Claim | Source symbol | Class |
|---|---|---|
| Cure outcome from soil temp/blight/quality | `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` | source-verified |
| Curing days are advice; no day-by-day cure clock on the lot | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | source-verified |

Finding PT-02 (Medium): the 10-14 day cure is collapsed into a single harvest-time
grade input; there is no temporal cure window during which conditions can improve
or spoil the lot. Fix: persist a cure start and advance storability per day.

## Stage 10 - Sale economics
All gates pass. `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
`#GRADE_DISCOUNTS`; contract gate `timing-curves.ts#contractSettlementMode`,
`#CONTRACT_FALLBACK_FACTOR` 0.8.

## Stage 11 - Storage
Gates: E/R/X/F/O pass; S partial.

| Claim | Source symbol | Class |
|---|---|---|
| Cellar rot share accrues from warm wet days | `src/farmbench/engine/crop-quality.ts#potatoCellarRotSharePct` | source-verified |
| Clamp protection priced | `src/farmbench/engine/crop-quality.ts#protectClampLot` | source-verified |
| Root frost exposure | `src/farmbench/engine/crop-quality.ts#rootFrostExposureLossPct` | source-verified |

Finding PT-03 (Low): the storage-temperature bands are applied through generic
stored-quality aging; verify the 4-10 C / 90-95% RH band is the one priced.

## Stage 12 - Unsellable output
All gates pass. `src/farmbench/engine/market-sale-paths.ts#refusedSaleDisposal`,
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage 13 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed potato run executed; the
550 cwt x 1,200c reference is a paper gross.
