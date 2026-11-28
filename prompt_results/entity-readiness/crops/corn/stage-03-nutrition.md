# Stage 3: Nutrition: good and bad — corn (field)

**Stage verdict: Fully functional.** N/P/K applications, uptake curves, harvest export and the tasselling N gate are live.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| N reference | `src/farmbench/catalog/data/crops/corn.json:103 / engine/crop-nutrients.ts#nitrogenFruitSetFactor` | source-verified | 148 lb/ac with no automatic credit; N gated at VT |
| Uptake/export | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake/#settleCropNutrientsAtHarvest / nutrient-demand.ts#cumulativeBetaUptake` | source-verified | removal debits the soil pool, capped by available pool |
| Loss paths | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa/#nutrientMassBalance` | source-verified | fall N on wet ground denitrifies/leaches |

## Complete end-to-end trace

- Nutrition: `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` → `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`/`#settleCropNutrientsAtHarvest`, uptake curve `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`/`#betaUptakePeak`; denitrification via `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa` and `nutrientMassBalance`.
- Over-application burn factors are live (`spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER`); corn cannot fix its own nitrogen.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
