# Stage 3: Nutrition: good and bad — corn early hybrid

**Stage verdict: Fully functional.** 150 lb/ac N with corn uptake math and a 195 bu/ac ceiling; export debits the pool.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| N reference | `src/farmbench/catalog/data/crops/corn_early.json:103 / yield.ts#waterStressCropIdFor:219` | source-verified | 150 lb/ac, no credit; alias routes into corn uptake curve |
| Uptake/export | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake/#settleCropNutrientsAtHarvest / nutrient-demand.ts#cumulativeBetaUptake` | source-verified | N/P/K move and harvest export debits soil |
| Ceiling independence | `src/farmbench/catalog/data/crops/corn_early.json:59-62 / varieties.ts:49-50` | source-verified | 195 bu/ac ceiling bounds the lot; 0.96 yield factor, not the corn ceiling |

## Complete end-to-end trace

- Nutrition: `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` → `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`/`#settleCropNutrientsAtHarvest`, uptake curve `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`/`#betaUptakePeak`; denitrification via `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa` and `nutrientMassBalance`.
- The lower ceiling does not silently reduce the 150 lb/ac recommendation.

## Findings at this stage

No separate defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
