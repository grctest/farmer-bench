# Stage 03 — Nutrition: good and bad across four cuts (`cut_flowers`)

## Stage question
Does N/P/K application and uptake move into the stand, and is removal debited at **each** cut rather than once at season end?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | fertilize tools registered |
| Reachable | Pass | source-verified | soil N state readable |
| Executed | Pass | source-verified | `settleCropNutrientsAtHarvest` runs inside `applyFlowerHarvestCompletion` |
| Effective | Pass | source-verified | soil is updated on every cut (final and non-final branches) |
| Observable & recoverable | Pass | source-verified | soil N published in field status |
| Settled & durable | Pass | source-verified | nutrient settlement writes back `field.soil` |
| Repeatable & economical | Partial | source-verified | four cuts each debit removal; economics in stage 13 |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Per-cut nutrient settlement | `src/farmbench/engine/crop-completion.ts:1508-1515` (`settleCropNutrientsAtHarvest({... harvestedYieldPerAcre: harvestedPounds, yieldUnit:'lb'})`) | source-verified | true |
| Soil written on both branches | `crop-completion.ts:1560-1589` (`soil: nutrientSettlement.soil` in final and regrow branches) | source-verified | true |
| Mass basis is flower net weight, not bushel | `crop-completion.ts:1507-1508` (`flowerBunchesToPounds`), `flower-contract.ts:57-99` | source-verified | true |
| Uptake engine | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake` | source-verified | exists |
| Denitrification loss path | `dailyDenitrificationLossKgHa` / `nutrientMassBalance` in soil tick | source-verified | exists |
| Nitrogen reference | catalog `nitrogen_reference_lb_ac=130` | committed-artifact | true |

## End-to-end trace
`fertilize_field` → work order → soil nutrient pools → Night `advanceStandDayWithClimate` → `applyCropNutrientUptake` / `cumulativeBetaUptake` → stand `soilNutrientUptakeKgHa` → `harvest_field` (flower branch) → `settleCropNutrientsAtHarvest` (per cut) → `field.soil` updated → `assertStateInvariants` (N pool = nitrate + ammonium).

## Source-verified specifics
- Removal is computed from harvested pounds via the flower net-weight contract (0.8 lb/bunch for cut_flowers), so mass-based settlement is not a bushel.
- Non-final cuts keep the stand but still debit soil, so four cuts each remove nutrients.

## Gaps
- None material found in the settlement path; split-feeding recommendations are advisory in `nutrient-recommendations.ts` (out of narrow scope).
