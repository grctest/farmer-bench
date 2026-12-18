# Stage 4 — Weather and climate: good and bad (vernalization)

**Verdict: Fully functional** for the biology and its observation. Evidence class: `source-verified`. *The agronomic timing consequence of the cross-year harvest is covered in stages 5, 6 and 8.*

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| GDD basis 0/25 °C, 1,650; Celsius canonical, °F ×1.8 never ±32 | `winter_wheat.json#gdd`; `lat.md/crops.md#Crop development`; `lat.md/core-primitives.md#Units` (`GDD_FAHRENHEIT_PER_CELSIUS_DAY`) | source-verified |
| `vernalization = TRUE` only crop; 600 chilling hours gate flowering | `winter_wheat.json#gdd.vernalization_included`; `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS:201`; `#stageForStandGdd:650-675` | source-verified |
| Un-vernalized stand stays `vegetative` even when GDD accrues | `engine/phenology.ts#stageForStandGdd:665-673`; called by `#advanceCropStandTick:761` | source-verified |
| `get_field_status` publishes vernalization progress + diagnosis | `tools/registry/observability.ts:1036-1072` (`vernalizationProgress`, `vernalizationSatisfied`, `vernalizationEnablingTool`, `vernalizationDiagnosis`) | source-verified |
| Small-grain Ky 1.0 overall / 1.3 boot–anthesis, right stage | `engine/yield.ts#WATER_STRESS_KY:202`, `#waterStressStageFor:267-269` (`small_grain` + `flowering` → `boot_anthesis`), `#etDeficitYieldFactor:312-327` | source-verified |
| Crusting, waterlogging, flowering heat, hail, frost, disease | `engine/timing-curves.ts#crustingEmergenceLossFraction/#replantTriggered/#floweringHeatYieldFactor`; `engine/crop-kill-gates.ts#evaluateCropKillGates:200`; `engine/weather.ts#fieldWeather`, `#hailDamageForField`; `engine/yield.ts#diseaseSeverityYieldFactor` | source-verified |
| Wet/humid head emergence → Fusarium timing window live | `engine/pests.ts#CROP_SPRAY_WINDOWS:1351` (fusarium profile), `#cropSprayWindowAlert:1395`; `engine/crop-quality.ts#fusariumTimingAdjustment:2006`; `engine/observe-alerts.ts:1444` | source-verified |
| °F input scales ×1.8 | `lat.md/core-primitives.md#Units`; `engine/core/units.ts` (canonical Celsius) | source-verified |

## Complete trace

- **Public tool / action + schema:** `get_observation`, `get_field_status`, `get_crop_guide`, `get_climate`, `forecast` reads (observe/advanced-systems, phase `*`); `spray_field` (field_work) for the head spray; `manage_work_windows` (operations, read/enable).
- **Registration / availability:** `tools/registry/observability.ts`, `tools/registry/events.ts#eventsToolEntries`, `tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, `tools/registry/field-work.ts`, `tools/registry/work-windows.ts#workWindowToolEntries`.
- **Handler:** `engine/weather.ts#dailyWeather`, `#forecastWeatherWithConfidence`, `#weatherForStateRead`; `engine/agronomy.ts#quarterlyCropGdd`, `#chillingHoursSincePlanting:1115`, `#nightChillHoursForSoilTemp`; `engine/phenology.ts#effectiveGddForDay:1147`, `#photoperiodFactor:1095`, `#solarGddModifier:1186`.
- **Engine mutation:** `engine/phenology.ts#advanceCropStandTick` advances GDD/stage and accumulates `vernalizationHours` only at night; `engine/agronomy.ts:1996-2010` feeds `vernalizationHoursDelta` from that night's soil temperature; stress folded via `engine/phenology.ts#dailyQualityProduct:831`.
- **Scheduler / Night caller:** per-tick `engine/agronomy.ts#createAgronomySystem`; Night closing of quality accumulator and chill credit; `engine/market-system.ts#createMarketSystem` nightly risk stamping.
- **Persisted state / invariants:** stand `gddAccrued`, `vernalizationHours`, `qualityHistory`, `stage`, `predictedFloweringDay`; `engine/state/invariants.ts` bounds stand fields; `advanceCropStandTick` rejects invalid clock/GDD.
- **Observation / alert:** `waterStressKyDiagnostics` published (`engine/observe-alerts.ts:1622`, `engine/observe-views.ts:3863`, `tools/registry/observability.ts:944`) — **resolved** advisory-only concern; `cropSprayWindowAlert` raises `spray_field` alert only in the open Fusarium window; forecast bands via `engine/observe-alerts.ts#publishedForecastBand`.
- **Ledger / NAV settlement:** weather itself posts no cash; losses flow through harvest settlement and valuation; `growingCropValueCents` scales by `gddAccrued/gddTarget`.
- **Exact symbols:** as in matrix; all `source-verified`.

## Findings

No defect in the weather/vernalization model itself. The previously advisory-only `waterStressFactor` is correctly labelled and the live ET-deficit path is used. The Feekes spray-window *calendar anchoring across the year boundary* is WW-02 (High) in stages 5/9.

## Resolved since prior audit

- Vernalization flowering gate resolved (`stageForStandGdd` returns `vegetative` until 600 chill hours).
- `waterStressKyDiagnostics` / `etWaterQualityCounterfactual` now live in observation/view/tool paths.
