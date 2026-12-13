# Stage 3 — Nutrition: good and bad

**Stage question:** Do N/P/K move into the ornamental stand and get debited at the stem cut on a bunch basis, without the oilseed 50 lb/ac default?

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
| Own ornamental uptake baseline 95/45/75 lb/ac at 5,400 bunch/ac | `src/farmbench/engine/nutrient-demand.ts` (`sunflower_flowers` baseline) | source-verified | confirmed |
| Beta uptake over thermal time | `#cumulativeBetaUptake`, `#betaUptakePeak` | source-verified | confirmed |
| Per-tick uptake | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | source-verified | confirmed |
| Removal at cut uses pounds from the flower converter | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`flowerBunchesToPounds`, `settleCropNutrientsAtHarvest`) | source-verified | confirmed |
| No oilseed default: the baseline is keyed by `sunflower_flowers` | `#cropUptakeBaseline('sunflower_flowers')` | source-verified | confirmed |
| Fertilizer application path | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` | source-verified | confirmed |
| Denitrification / mass balance | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` | source-verified | confirmed |

## Trace

Plant → daily beta-curve uptake → cut → bunch count converted to pounds → nutrient removal debited → stand reset → next cut. A heavy single N application is possible but the curve spreads demand, so it does not satisfy late demand.
