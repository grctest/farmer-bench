# Stage 4: Best and worst use

Entities `fertilizer-p2o5` / `fertilizer-k2o`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Best use: sufficiency | P/K uptake is Liebig-limited by the soil pool, so adding P/K raises `nutrientQuality` until sufficiency reaches 1 (`src/farmbench/engine/crop-nutrients.ts:226-275`). | source-verified |
| Best use: placement memory | Surface P applications raise `phosphorusStratification` by 0.02, which only bites through `soilMemoryYieldFactor` above 0.5 (`src/farmbench/engine/crop-operations.ts:668-677`; `src/farmbench/engine/soil.ts:1342-1352`; `src/farmbench/engine/yield.ts:364-380`). | source-verified |
| Worst use: runoff | P/K above 12/90 kg/ha is removed on rain in proportion to transport, capped at 8 % of the pool (`src/farmbench/engine/soil.ts:1420-1456`; settlement caller `src/farmbench/engine/agronomy-field-weather.ts:350-383`). | source-verified |
| Worst use: burn | `phosphorusBurn`/`potassiumBurn` require soil P/K > 1500 kg/ha and P/K > 25× crop demand (`src/farmbench/engine/spatial-nutrients-spray-health.ts:88-98, 276-299`). | source-verified |
| Worst use: erosion | Eroded topsoil carries enriched surface P/K out of the field (`src/farmbench/engine/soil.ts#applyErosionSoilDebit`). | source-verified |
| Carryover | Unused soil P/K persists into the next stand/season. | source-verified |
| Window | P/K have no crop-stage cutoff; only the general phase gate (`M/A/E`) applies (`src/farmbench/tools/registry/field-work.ts:591`). | source-verified |
| Observability | `get_nutrient_status`, `get_nitrogen_balance` and field-status runoff rows are registered (`src/farmbench/tools/registry/observability.ts:2538-2555, 2578-2580`; `src/farmbench/engine/observe-views.ts:2997-3006`). | source-verified |

## Trace

- Public tools: `fertilise_field`, `get_nutrient_status`, `get_field_status`.
- Engine mutation: pool add (`src/farmbench/engine/crop-operations.ts:576-582`), runoff loss (`src/farmbench/engine/agronomy-field-weather.ts:350-383`), uptake (`src/farmbench/engine/crop-nutrients.ts:267-275`).
- Persisted state: soil P/K pools, phosphorus stratification, stand quality.
- Observation/alert: `nutrient:status` alert on erosion or P > 12 / K > 90 (`src/farmbench/engine/observe-alerts.ts:1183-1192`).

## Findings

- **PK-1 (Medium):** runoff is gated to "managed" fields. `runoffForField` returns `{0,0}` unless the field has a crop stand, residue or an erosion record (`src/farmbench/engine/soil.ts:1392-1397`), and agronomy computes runoff only when `managedField` is true (`src/farmbench/engine/agronomy-field-weather.ts:157-160, 357-367`). A pre-plant P/K application on a bare opening field therefore cannot exhibit the documented runoff loss until a stand exists.
- **PK-3 (Low):** P/K burn is effectively unreachable in a year. The burn term requires soil P/K > 1500 kg/ha and a >25× demand ratio (`src/farmbench/engine/spatial-nutrients-spray-health.ts:88-98, 276-299`), while the legal maximum is 300 lb/ac per order and opening pools are 10-20 kg/ha P and 90-150 kg/ha K (`src/farmbench/engine/soil.ts:172-186`). Over-application is therefore penalised mainly by runoff, not by burn.

## Stage verdict

**Partial.** Good and bad use differ (sufficiency versus runoff/erosion), but runoff is unobservable in the likeliest application window and the burn penalty is out of reach.
