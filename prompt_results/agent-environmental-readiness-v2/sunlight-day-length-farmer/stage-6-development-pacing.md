# Stage 6 — Development pacing

**Functional for quality/harvest timing; the number shown to the agent is the wrong accumulator.** GDD-driven stage transitions change quality accumulation, maturity detection and harvest timing, so they are not cosmetic labels.

## Design intent

`lat.md/crops.md#Crop development` and `#Yield and harvest` expect stage transitions to fold stress into daily quality and thus harvest grade/yield; `lat.md/tool-catalog.md#Observation and memory` expects the agent to see that progress.

## What works

- `stageForGdd` fraction bands (`planted/emergence/vegetative/flowering/grain_fill/mature` at 0/0.15/0.5/0.7/0.95) are computed from `stand.gddAccrued / stand.gddTarget` every tick (`phenology.ts#advanceCropStandTick:356-365`, `#stageForGdd:276-291`).
- At Night the daily quality product folds water/nutrient/thermal/pest/physical/management categories with crop-specific sensitivities (`phenology.ts:371-408`, `#dailyQualityProduct:410-449`, `CROP_STRESS_WEIGHTS:463-490`), and feeds `biologicalYieldPerAcre` growth (`phenology.ts:391-404`).
- Harvest reads maturity from the stand and derives biological yield from `yieldPotentialPerAcre × cumulativeQuality` (`crop-completion.ts#harvest...:815-868`), so a light-paced stage shift would change bushels.
- GDD-derived stage is used by pollination (`agronomy.ts:663-676`), flowering heat (`agronomy.ts:1022-1038`) and pest/quality folds, so stage labels carry consequences.

## What is broken / missing for an AI agent

- `FieldObservation.gddAccrued` is populated from `field.gddAccrued` (`observe-views.ts:1146`), which is incremented even when no stand exists (`agronomy.ts:707-710,815`) and is not reset at planting (stand settlement spreads the prior field). The stand GDD that actually drives `stageForGdd` is `stand.gddAccrued` (`phenology.ts:66,356-364`). An agent reading observed GDD can therefore misjudge how close a stand is to flowering/maturity.
- No `gddFraction` or `gddToFlowering` is published even though both keys are accepted in the fallback schema (`input-schema-fallbacks.ts:115,583`); `predictedFloweringDay` uses a flat 12 GDD/day projection (`phenology.ts:10,28-32`), not live thermal progress.
- Dead/duplicate advance paths remain: `advanceStandDayWithClimate` (`phenology.ts:735-785`) and `advanceStandDay` are not called by the running season (live path is `quarterlyCropGdd → effectiveGddForDay → advanceCropStandTick`), and `vernalizationFraction`/`daylightResponseFactor` are unused aliases (`phenology.ts:683-685`). A stale `src/farmbench/engine/agronomy.ts.new` duplicates the whole module but is not matched by `tsconfig include: ["src/**/*.ts"]`.

## How to fix

Publish `stand.gddAccrued`, `gddTarget` and `gddFraction` (and a weather-aware `gddToFlowering`) in `observe-views.ts:1267-1304`; either stop accruing `field.gddAccrued` on bare fields and reset it at planting/harvest, or rename the observed field to `standGddAccrued`. Delete or route the unused phenology advance helpers and remove `agronomy.ts.new`. Add a regression test asserting observed GDD equals stand GDD after planting and after a full season.

Citations: [[lat.md/crops#Crop development]], [[lat.md/crops#Yield and harvest]], [[lat.md/tool-catalog#Observation and memory]].
