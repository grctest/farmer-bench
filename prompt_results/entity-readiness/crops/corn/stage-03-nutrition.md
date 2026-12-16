# Stage 3 - Nutrition: good and bad

Verdict: **partially functional**. Evidence class: source-verified (no runtime probe).

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | fertilizer work orders, amendment/mrtn read tools |
| Reachable | pass | products, cash, spreader kit and field windows gate booking |
| Executed | pass | `createFertilizerWorkOrder` -> completion -> soil pools |
| Effective | pass | uptake, burn, denitrification and export move N/P/K |
| Observable | pass | nutrient advice and stress readouts |
| Settled | pass | harvest export reconciles against the soil pool |
| Repeatable | partial | the uptake baseline is keyed to a fixed 200 bu/ac reference |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Product rate converts to N/P/K | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` | source-verified |
| Split/incorporation retention bounded | `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication` | source-verified |
| Beta-shaped uptake over thermal time | `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake` | source-verified |
| Max rate enforced per product/crop | `src/farmbench/engine/nutrient-timing.ts#FERTILIZER_MAX_RATE_LB_PER_ACRE` | source-verified |
| Denitrification/loss path | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa` | source-verified |
| Harvest export capped by pool | `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | source-verified |
| Uptake baseline uses a 200 bu/ac corn reference while the catalog ceiling is 220 bu/ac | `src/farmbench/engine/nutrient-demand.ts#cropUptakeBaseline` vs `src/farmbench/catalog/data/crops/corn.json` | source-verified |

## Findings

- CR-02 (Low): the corn nutrient baseline is anchored at 200 bu/ac while the
  catalog ceiling is 220; the two authorities should be reconciled or the
  difference documented. Fix: derive the baseline reference from the crop
  ceiling in `cropUptakeBaseline` or publish the chosen reference explicitly.
  Positive regression: 220 bu/ac lot exports at least the baseline removal.
  Negative: a 200 bu/ac lot is unchanged.
