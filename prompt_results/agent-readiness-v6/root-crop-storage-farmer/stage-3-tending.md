# Stage 3 - Tending

Scouting, spraying, fertilising and irrigating potatoes/sugar beets, including label/REI/buffer gates and blight pressure. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `scout_field` (`*`), `spray_field`, `fertilise_field`, `irrigate_field` (`M/A/E`) registered once | `src/farmbench/tools/registry/field-work.ts:369,469,588,698` | source-verified | Pass |
| Label/REI/buffer | `checkApplicationLabel` evaluates the label for the crop/stage; blocking reasons are PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED by default, with strict mode adding stage, pollinator, rate/annual cap, RUP certification, wind, drift, rainfast and inversion | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`; `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS`, `#STRICT_BLOCKING_LABEL_REASONS` | source-verified | Pass |
| Harvest gate | `harvestAllowed` enforces PHI/REI and label constraints at harvest, so spraying then harvesting early is refused | `application-constraints.ts#harvestAllowed` | source-verified | Pass |
| Carryover | `carryoverPlantBackDays` derives the plant-back interval from the persisted carryover value | `application-constraints.ts#carryoverPlantBackDays` | source-verified | Pass |
| Blight | Blight pressure enters the quality path through `potatoBlightQuality(blightPressure)`, consumed by agronomy, not only displayed | `src/farmbench/engine/crop-quality.ts#potatoBlightQuality`; `src/farmbench/engine/agronomy.ts:1709` | source-verified | Pass |
| Soil/nutrient | Fertiliser application settles through the nutrient path (`applyNutrients` / crop nutrient uptake), bounded by soil pools | `src/farmbench/engine/soil.ts#applyNutrients`; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | source-verified | Pass |
| Work-window recovery | Orders gate on `workWindowGateForOrder`; a blocked window is a reason with a next window, not a lost order | `src/farmbench/engine/scheduler/index.ts:628-630`; `src/farmbench/engine/work-windows.ts#workWindowGateForOrder` | source-verified | Pass |
| Executed | Actions create/complete work orders through `applyFieldOperationCompletion` | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified | Pass |
| Rejections | Label/window/cash refusals are domain codes with unchanged state | `work-order-label-checks.ts`; `tool-codes.ts` taxonomy | source-verified | Pass |

## Notes

- The blight quality function is a pure engine rule with a live agronomy caller, so it is part of settlement rather than an advisory readout (source-verified).
- The carryover plant-back helper is newly relevant and is consumed by the application constraint path (source-verified).
