# Stage 04 — Weather and climate: good and bad

**Verdict: Functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | What was verified | Source symbol | Evidence |
|---|---|---|---|
| Exposed | Potato GDD basis 7.2/29 °C and 1,350 °C-days, `vernalization_included:false`, `soil_temp` gate 7.2 °C; `get_crop_guide` publishes the calendar and the day-140 final planting day | `src/farmbench/catalog/data/crops/potato.json`; `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES:100` | source-verified |
| Executed | Standard gdd path `gddForDay` (base/upper), `stageForStandGdd`, `advanceCropStandTick` (live per-day), `effectiveGddForDay` (zones), `solarGddModifier`, `photoperiodFactor`; potato is day-neutral (no vernalization / no light sensitivity) | `src/farmbench/engine/phenology.ts#gddForDay:512`, `#stageForStandGdd:654`, `#advanceCropStandTick:751`, `#photoperiodFactor:1146`, `#solarGddModifier:1237`; `src/farmbench/engine/agronomy.ts:1222` | source-verified |
| Effective | Units: GDD are canonical Celsius-days; `fahrenheitDaysToCelsiusDays` scales by 1/1.8 (no ±32 offset); absolute temps use `fahrenheitToCelsius` | `src/farmbench/core/units.ts:151-180`; `src/farmbench/engine/weather.ts#dailyWeather` | source-verified |
| Effective | Crusting after planting: `CRUSTING_EMERGENCE` and `crustingEmergenceLossFraction` / `crustingStandFactor` reduce stand population (and drive `replantRecommended`), with an alert | `src/farmbench/engine/timing-curves.ts#CRUSTING_EMERGENCE:440`, `#crustingEmergenceLossFraction:450`, `#replantTriggered:559`; `src/farmbench/engine/crop-zones.ts:2023,2045`; `src/farmbench/engine/observe-alerts.ts` | source-verified |
| Effective | Waterlogging / soil saturation drives denitrification and trafficability; ET deficit through `WATER_STRESS_KY` (`potato` has stage entries: `grain_fill 1.4`, `flowering 1.2`) feeds `etDeficitYieldFactor`; `waterStressKyDiagnostics` is published from observation/view/tool; `workStressFactor` remains advisory-only | `src/farmbench/engine/yield.ts#WATER_STRESS_KY:199`, `#etDeficitYieldFactor:319`; `src/farmbench/engine/water-rights.ts:918`; `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics:212` | source-verified |
| Effective | Late blight: `potatoBlightPressure` (mild 10–30 °C + precipitation + canopy stage + prior potato seasons) is computed every Night, stored on `field.cropQuality` and multiplies `potatoBlightQuality` into the daily quality product | `src/farmbench/engine/crop-quality.ts#potatoBlightPressure:87`, `#potatoBlightQuality:131`; `src/farmbench/engine/agronomy.ts:1578,1793,2288` | source-verified |
| Effective | Blight/PVY/blackleg profiles exist (`potato_late_blight`: degree-day 320, leaf wetness 10 h, action 0.15, max loss 0.5; `potato_pvy` and `potato_blackleg` are marked `provisional:true`); `CROP_SPRAY_WINDOWS.potato` opens −10/+14 days around projected flowering at 0.3 pressure; `cropSprayWindowAlert` is an observation alert naming `spray_field` | `src/farmbench/engine/pests.ts:427,445,460,1365,1421`; `src/farmbench/engine/observe-alerts.ts:1692` | source-verified |
| Effective | Label gate: `fungicide-blight` is potato-only, PHI 7 days, max rate 1.2 L/ac, 20 m buffer, vegetative–flowering window; PHI violations cap the lot at `sample` | `src/farmbench/engine/application-constraints.ts:772`; `src/farmbench/engine/crop-completion-harvest.ts:940-960` | source-verified |
| Observable | Forecast: field status publishes `predictedFloweringDay`, `frostEscape` (p10/p50/p90 via `projectedAnthesisDayPercentiles`), `waterStressKy`, `etDemandMm`/`etActualMm`/`etDeficitMm`, hail/frost flags and a `cureForecast` | `src/farmbench/engine/observe-views.ts:5970-6060,5351`; `src/farmbench/engine/phenology.ts#predictedFloweringDayFor:22` | source-verified |

## Trace notes

- `advanceStandDayWithClimate` is a test-only helper (no `src/` caller); the live per-day authority is `advanceCropStandTick`, as recorded in the implementation notes.
- `potato_pvy` and `potato_blackleg` are selectable only when `includeProvisional:true` (advisory/scout reads); the settlement path (`settlementProfile` at harvest and the first-match agronomy pressure) resolves `potato_late_blight`. This is intentional in code comments but means PVY/blackleg have no settlement effect.
- **Blight pressure is stored as the latest Night's value, not a season peak.** `agronomy.ts` overwrites `field.cropQuality` each Night with that day's `potatoBlightPressure`. Cumulative quality does capture the season (via `potatoBlightQuality`), but the harvest-time blight-timing grade (`potatoBlightTimingAdjustment`, which needs ≥0.3) and `potatoCureOutcome`'s `blightPenalty` read the last night's value. See F-06.

## Relevant findings

- F-06 (Medium): persisted state-derived blight pressure is not published in `get_field_status`, and is overwritten nightly rather than peak-held.
