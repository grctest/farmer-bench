# Stage 03 — Nutrition: good and bad (`sunflower_flowers`)

## Stage question
Does N/P/K application and uptake move into the stand, is removal debited at the stem cut on a stem/bunch basis (not the oilseed test-weight basis), and is the recommendation not silently replaced by the oilseed `sunflower` default?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | fertilize tools |
| Reachable | Pass | source-verified | |
| Executed | Pass | source-verified | `settleCropNutrientsAtHarvest` in flower completion |
| Effective | Pass | source-verified | soil updated each cut |
| Observable & recoverable | Pass | source-verified | soil N published |
| Settled & durable | Pass | source-verified | soil persists |
| Repeatable & economical | Partial | source-verified | per-cut debit; economics stage 13 |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Per-cut nutrient settlement | `src/farmbench/engine/crop-completion.ts:1508-1515` | source-verified | true |
| Mass basis is flower net weight (1.2 lb/bunch), not bushel | `crop-completion.ts:1507-1508`; `src/farmbench/engine/flower-contract.ts:57-62` | source-verified | true |
| Soil written on regrow and final branches | `crop-completion.ts:1560-1589` | source-verified | true |
| Uptake engine | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake` | source-verified | exists |
| Nitrogen reference (flower, not oilseed) | catalog `nitrogen_reference_lb_ac=95` | committed-artifact | true |
| No oilseed bushel seed-rate basis | `src/farmbench/catalog/seed-populations.ts:89` (`SEED_BUSHEL_CROP` excludes flowers) | source-verified | true |

## End-to-end trace
`fertilize_field` → soil pools → Night uptake → stand `soilNutrientUptakeKgHa` → `harvest_field` → `applyFlowerHarvestCompletion` → `settleCropNutrientsAtHarvest(harvestedPounds, 'lb')` → `field.soil` → invariants (N pool = nitrate + ammonium).

## Source-verified specifics
- Nutrient export uses the ornamental net-weight contract, so it is not the oilseed 2,200 lb/ac bushel basis.
- Removal is debited on every cut because the settlement runs before the regrow/clear branch.

## Gaps
- None material in settlement; split-feeding guidance is advisory.
