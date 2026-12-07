# Stage 03 - Nutrition (sunflower)

**Stage question:** Does the 50 lb/ac N reference drive real N/P/K uptake, sufficiency stress and harvest export on the oilseed pound basis, and are over-application, stale lime and wet-ground losses modelled?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass (`fertilise_field`, `get_nutrient_status`) | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (whole-field) | source-verified |
| Effective | Pass (uptake, sufficiency, export) | source-verified |
| Observable & recoverable | Pass (`get_nutrient_status`) | source-verified |
| Settled & durable | Partial (whole-field export settles; zone harvest does not) | source-verified |
| Repeatable & economical | N/A (nutrition stage) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| 50 lb/ac N reference | `src/farmbench/catalog/data/crops/sunflower.json:108` | source-verified | present |
| Uptake shape (N alpha/beta 3.2/3.2) | `src/farmbench/engine/nutrient-demand.ts:94-98` | source-verified | present |
| Target-yield demand (2,500 lb/ac, 112 kg N/ha) | `src/farmbench/engine/nutrient-demand.ts:211-217` | source-verified | present |
| Per-unit removal: 0.03 lb N / lb, 0.015 P2O5, 0.02 K2O | `src/farmbench/engine/nutrient-demand.ts:345-350` | source-verified | present |
| `cumulativeBetaUptake` / `betaUptakePeak` | `src/farmbench/engine/nutrient-demand.ts` (exported) | source-verified | live |
| `applyCropNutrientUptake` | `src/farmbench/engine/crop-nutrients.ts` | source-verified | live in agronomy |
| `settleCropNutrientsAtHarvest` | `src/farmbench/engine/crop-nutrients.ts`; called `src/farmbench/engine/crop-completion-harvest.ts:606-613` | source-verified | whole-field only |
| `nitrogenStressFactor` falls with low sufficiency | `src/farmbench/engine/yield.ts:98-108` | source-verified | live via Liebig sufficiency |
| Denitrification / leaching on wet ground | `dailyDenitrificationLossKgHa`, `nutrientMassBalance` in `src/farmbench/engine/soil.ts` | source-verified | exported |

## End-to-end trace

`fertilise_field` -> `fertilizerNutrientApplication` (`src/farmbench/engine/fertilizer.ts`) -> `applyNutrientFlux` (`soil.ts`) -> agronomy `cropNutrients` (beta uptake, sufficiency) -> `nitrogenStressFactor` in stand quality -> harvest `settleCropNutrientsAtHarvest` (`crop-completion-harvest.ts:606`) -> soil pool debited; `nutrientMassBalance` / `dailyDenitrificationLossKgHa` close the balance.

## Source-verified specifics

- Sunflower is not a legume: `legumeNitrogenCreditLbAc` returns 0 for a preceding sunflower, and sunflower itself receives no N credit (`nitrogen_credit_lb_ac: null`, `sunflower.json:63`).
- Per-unit export is pound-denominated (`yieldUnit: 'lb'`), so a 2,200 lb/ac harvest removes ~66 lb N/ac, above the 50 lb/ac reference - the reference is a recommendation, not a cap.
- The `sunflower` demand entry is separate from `cut_flowers`/`sunflower_flowers`, so ornamental shapes never leak into the oilseed.

## Gaps

- `settleCropNutrientsAtHarvest` is called only from the whole-field completion (`crop-completion-harvest.ts:606`); the zoned harvest commit (`crop-zone-commit.ts:488-497` -> `harvestZone`) does not reconcile nutrient export against the soil pool. On the default zoned opening a harvested sunflower lot does not debit the soil N/P/K pool. (Part of SUF-01.)
