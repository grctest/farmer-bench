# Stage 5: Sufficiency — lime-ph-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`phQualityFactor` and `nutrientSufficiency` through `createAgronomySystem` into growth/yield, then `get_nutrient_status` and `get_field_status`; pH changes must alter persisted soil and production rather than only a recommendation.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_nutrient_status`, `get_field_status` (`*`); no direct sufficiency mutation tool | source-verified |
| Provider schema / fallback / aliases | Read-only field/nutrient keys | source-verified |
| Dispatcher validation | Read-only | source-verified |
| Handler | Reads publish `soil.ph` and nutrient pools from persisted state | source-verified |
| Engine mutation | `applyLime` mutates `soil.ph`; `phQualityFactor` is consumed by `createAgronomySystem` and `nutrient-demand`; `nutrientSufficiency` is consumed by `crop-nutrients`/`nutrient-demand` on live uptake | source-verified |
| Scheduler / Night caller | Night agronomy pass computes growth stress from state-derived pH and sufficiency | source-verified |
| Persisted state / invariants | `field.soil.ph`, pools and `field.lime` persist across ticks | source-verified |
| Observation / alert | `get_nutrient_status` and `buildObservation` disclose pH/pools; no explicit sufficiency delta line | source-verified |
| Ledger / NAV / scoring | Sufficiency affects yield, which affects graded sale value and NAV at harvest | source-verified |

## Positive path

An acid field corrected by lime raises `phQualityFactor` toward 1 in the next Night pass, increasing yield and grade relative to an unlimed control.

## Negative / guard path

Neutral soils (pH 6–7) get factor 1 and are unaffected; the fixed soil-class ceiling stays separate from pH, so liming cannot lift a class-capped ceiling. Lime applied without incorporation earns only ~30% immediate credit until a tillage pass.

## Exact source citations

- src/farmbench/engine/soil.ts#applyLime#phQualityFactor#nutrientSufficiency
- src/farmbench/engine/agronomy.ts#createAgronomySystem
- src/farmbench/engine/nutrient-demand.ts
- src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake
- src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor#LIME_STALE_SEASONS

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- No new finding unique to this stage.
