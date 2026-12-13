# Stage 3 — Nutrition across four cuts

**Stage question:** Do N/P/K move into the stand and get debited at every cut, using a bunch basis rather than a grain basis?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Flower uptake baseline N 130 / P2O5 60 / K2O 120 lb/ac at 12,000 bunch/ac | `src/farmbench/engine/nutrient-demand.ts` (`cut_flowers` baseline) | source-verified | confirmed |
| Beta uptake spreads demand over thermal time | `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak` | source-verified | confirmed |
| Soil uptake accumulates per tick | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | source-verified | confirmed |
| Removal is settled at each cut in pounds | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`settleCropNutrientsAtHarvest(... harvestedPounds ..., yieldUnit: 'lb')`) | source-verified | confirmed |
| Bunch-to-pounds conversion is flower-specific | `src/farmbench/engine/flower-quality.ts#flowerBunchesToPounds` | source-verified | confirmed |
| Residue is returned per cut | `residueKgHaForHarvest(crop.id, harvestedPounds, 'lb')` and `carriedResidueKgHa` in `applyFlowerHarvestCompletion` | source-verified | confirmed |
| Denitrification and mass balance available | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` | source-verified | confirmed |
| Fertilizer application path | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` | source-verified | confirmed |

## Trace

Plant → daily uptake against the beta curve → each cut: harvested bunches → pounds (flower conversion) → `settleCropNutrientsAtHarvest` debits removal from the soil pools → stand resets with `soilNutrientUptakeKgHa` zeroed → next cut repeats. The fourth cut clears the stand and writes field history.

## Gaps

- Split feeding is possible because applications can occur between cuts; the uptake curve itself is per-crop GDD and resets each cut, so a single heavy application is not required. No defect found.
