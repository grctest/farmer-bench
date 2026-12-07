# Stage 03 - Nutrition (canola)

**Stage question:** Does the 80 lb/ac N reference drive real N/P/K uptake, sufficiency stress and harvest export on the 50 lb/bu basis, does canola receive **no** automatic legume N credit, and are over-application, stale lime and wet-ground losses modelled?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass (`fertilise_field`, `get_nutrient_status`) | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (whole-field) | source-verified |
| Effective | Pass (uptake, sufficiency, export, no legume credit) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Partial (whole-field export settles; zone harvest does not) | source-verified |
| Repeatable & economical | N/A (nutrition stage) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| 80 lb/ac N reference | `src/farmbench/catalog/data/crops/canola.json:103` | source-verified | present |
| Uptake shape | `src/farmbench/engine/nutrient-demand.ts:58` | source-verified | present |
| Target-yield demand (50 bu/ac, 154 kg N/ha) | `src/farmbench/engine/nutrient-demand.ts:204-210` | source-verified | present |
| Per-unit removal: 1.6 lb N/bu, 0.7 P2O5, 0.5 K2O | `src/farmbench/engine/nutrient-demand.ts:339-344` | source-verified | present |
| 50 lb/bu test weight | `src/farmbench/core/units.ts:36` | source-verified | present |
| `cumulativeBetaUptake` / `betaUptakePeak` | `src/farmbench/engine/nutrient-demand.ts` | source-verified | live |
| `applyCropNutrientUptake` | `src/farmbench/engine/crop-nutrients.ts` | source-verified | live in agronomy |
| `settleCropNutrientsAtHarvest` | `src/farmbench/engine/crop-nutrients.ts`; called `src/farmbench/engine/crop-completion-harvest.ts:606-613` | source-verified | whole-field only |
| `nitrogenStressFactor` | `src/farmbench/engine/yield.ts:98-108` | source-verified | live |
| **No legume N credit** from a preceding soybean/alfalfa/cover | `src/farmbench/engine/nutrient-recommendations.ts:261-270` (credit is only for alfalfa/dry-bean predecessors, and is a corn recommendation); `src/farmbench/engine/crop-quality.ts:624-636`; `src/farmbench/engine/field-history.ts:61-72` | source-verified | excluded |
| Denitrification / leaching on wet ground | `dailyDenitrificationLossKgHa`, `nutrientMassBalance` in `src/farmbench/engine/soil.ts` | source-verified | exported |

## End-to-end trace

`fertilise_field` -> `fertilizerNutrientApplication` -> `applyNutrientFlux` -> agronomy `cropNutrients` (beta uptake, sufficiency) -> `nitrogenStressFactor` -> harvest `settleCropNutrientsAtHarvest` -> soil pool debit; `nutrientMassBalance` closes.

## Source-verified specifics

- The defining negative test passes: canola is not a legume and is explicitly excluded from the legume +2% quality credit, and no legume N credit is added for it. An agent following soybean sees no free N bonus on canola.
- `canola.json` has `nitrogen_credit_lb_ac: null`, so canola banks no credit for a successor either.
- 60 bu/ac at 1.6 lb N/bu implies ~96 lb N removal against an 80 lb/ac reference - the recommendation is below removal at the ceiling, i.e. a recommendation, not a cap.

## Gaps

- `settleCropNutrientsAtHarvest` is only called from the whole-field completion; the zoned harvest commit (`crop-zone-commit.ts:488-497`) does not debit the soil pool. (Part of CAN-01.)
