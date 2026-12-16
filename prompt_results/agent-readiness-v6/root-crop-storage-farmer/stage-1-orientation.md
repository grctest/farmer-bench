# Stage 1 - Orientation

Verdict: **Fully functional**.

Goal: planting/harvest windows, root price units, rotation pressure and storage prerequisites are visible before committing.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Field status | `get_field_status` (`src/farmbench/tools/registry/observability.ts`) - stage, stress, harvest readiness, storage lot fields | source-verified |
| Soil | `get_soil_status`/`get_soil_report` (`soil.ts` readers) |
| Crop guide | `get_crop_guide` (`observability.ts:getCropGuide`) - stages, GDD, aliases | source-verified |
| Weather | `get_weather_forecast` with p10/p50/p90 | source-verified |
| Levers | `get_profit_levers` (`profit-opportunities.ts`) - storage/soil/pest levers | source-verified |
| Root units | `rootQuantityCwt` (`src/farmbench/engine/storage-logistics.ts`), cwt/t conversion | source-verified |
| Storage redirect | `src/farmbench/engine/observe-views-slices.ts:160` enables `store_root_crop` when a root structure exists, otherwise `store_grain` | source-verified |
| Rotation | `refinedRotationQualityFactor` (`crop-quality.ts`) with `ROTATION_INTERVAL_YEARS` for potato/sugar beet 3 | source-verified |

Read-only stage.

No findings at this stage.
