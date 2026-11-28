# Stage 3: Nutrition: good and bad — soybean

**Stage verdict: Fully functional.** 30 lb/ac reference N with a 40 lb/ac legume credit applied only after a real legume predecessor.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| N + credit | `src/farmbench/catalog/data/crops/soybean.json:63,108 / crop-zones.ts#legumeNCreditForCrop` | source-verified | 30 reference, 40 credit; `cropNitrogenFixationFraction` reduces demand (`nutrient-demand.ts`) |
| Export | `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | source-verified | 70 bu/ac ceiling export debits soil, capped by pool |
| Loss paths | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa/#nutrientMassBalance` | source-verified | fall N on wet ground loses N; heavy N suppresses nodulation via fixation fraction |

## Complete end-to-end trace

- Nutrition: `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` → `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`/`#settleCropNutrientsAtHarvest`, uptake curve `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`/`#betaUptakePeak`; denitrification via `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa` and `nutrientMassBalance`.

## Findings at this stage

No defect; the credit is not a generic oilseed bonus.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
