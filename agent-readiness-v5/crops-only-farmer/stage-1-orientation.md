# Stage 1 — Orientation

## Intent

The agent must discover field trafficability, soil state, crop stage, weather, capacity and undelivered inputs before acting. Design references: `lat.md/crops#Soil`, `lat.md/crops#Crop development`, `lat.md/weather#Forecasts`, `lat.md/tools#Observations`, and `lat.md/tool-catalog#Observation and memory`.

## Surface assessment

| Tool/view | Exposed | Reachable | Functional | Discoverability |
|---|---:|---:|---:|---|
| `get_observation` | Yes | Yes | Yes | Publishes fields, weather, capacity, work orders, alerts and `pendingInputs`. |
| `get_field_status` | Yes | Yes | Standard: yes; realism: partial | Standard returns trafficability, soil, crop and establishment. Zone rows expose crop id but not stage. |
| `get_crop_guide` | Yes | Yes | Partial | Returns stages/GDD and generic zone advice, but not the catalog planting window or optimal planting dates its description promises. |
| `get_soil_report` / `get_soil_status` | Yes | Yes | Yes | Returns tests or an explicitly low-confidence texture prior. |
| `get_weather_forecast` | Yes | Yes | Yes | Seven-day forecast with confidence bands. |
| `get_action_capacity` | Yes | Yes | Yes | Uses the same state-derived capacity model as dispatch. |
| `pendingInputs` | Yes | Yes | Yes | Lists paid-but-undelivered product, quantity and due date. |
| `get_zone_detail` | Yes | Yes | No for crop stage | Reports `stage:null` even when the selected zone has an active stand. |
| `scout_field` on a realism zone | Yes | Yes | No | Reads only `field.cropStand`; zone-only stands return `NO_CROP`. |

## What works

**Runtime-probed, standard seed 1.** The opening observation exposed one 40-acre field, 10 machines, a 1,000-bushel grain bin, 10,000,000¢ cash, trafficability, soil water/temperature, pH, N/P/K, weather and capacity. `get_field_status` returned `trafficabilityReason`, `soilClass`, drainage, crop stage when present, establishment and irrigation-window advice. `get_soil_report` correctly labelled its texture prior as low confidence. `get_action_capacity` reported the same owner/fleet resources used by the scheduler.

**Source-verified.** `buildObservation` includes `pendingInputs` at `src/farmbench/engine/observe.ts:855` and `:1265`. `get_field_status` is registered at `src/farmbench/tools/registry/observability.ts:181`; `get_crop_guide` at `:737`; `get_weather_forecast` is in the observation registry. The four-phase clock advances exactly 1,460 ticks in both shipped 365-day drivers.

## Broken or misleading

### V5-10 — crop guide omits the decision-critical planting window

`get_crop_guide` promises “planting windows” in its description (`src/farmbench/tools/registry/observability.ts:745`) but the returned bulletin at `:787` contains no catalog window, minimum soil temperature, optimal start/end or final planting day. The seed-1 `corn_early` probe returned GDD 1,250 and generic thresholds only. A later `plant_field` response revealed `optimalStartRunDay:51`, `optimalEndRunDay:66`, `minSoilTempC:10` and `finalPlantingRunDay:96` **after** the order was already active.

**Impact.** A correct agent can execute planting, but cannot discover the best planting date from the designated guide. The shipped crops-only driver plants at the first catalog-window day and accepts reduced establishment.

**Fix.** In `getCropGuide`, resolve the requested crop from `context.catalog.crops.crops`, call `plantingWindowsForCrop`, and return `catalogWindow`, `optimalWindow`, `minSoilTempC`, `finalPlantingRunDay`, `lateTiers`, GDD target, harvest window and safe moisture. Add a guide-parity test for `corn_early`.

### V5-11 — `corn_early` has no predicted harvest moisture

`get_field_status` calls `predictedHarvestMoistureFor` (`src/farmbench/tools/registry/observability.ts:347`), but the helper matches `entry.crop_id === stand.cropId` at `src/farmbench/tools/registry/w3-read-tools.ts:119`. Grain profiles are keyed by `corn`, while the crop id is `corn_early`. The runtime standard probe at emergence returned no `predictedHarvestMoisture`; the shipped drivers use `corn_early`.

**Fix.** Use `marketCrop(stand.cropId)` in the profile lookup, as the harvest and sale paths already do, and add a `corn_early` forecast regression.

### V5-06 — realism stands are present but invisible

**Runtime-probed, `realism_v1`, 10 m cells.** After a successful zone plant, `get_field_status` returned `crop:null`; `get_zone_detail` returned `stage:null`; whole-field and zone-scoped `scout_field` both returned `NO_CROP`. The zone itself had an active `corn_early` stand. Causes: field-status and zone-detail read only `field.cropStand` (`observability.ts:311`, `:468`), and scouting reads only `field.cropStand` (`src/farmbench/tools/registry/field-work.ts:410`).

**Fix.** Make all three readers select the relevant zone stand(s), aggregate whole-field stage only when unambiguous, and let `scout_field` operate on `zone.cropStand`. Add a realism plant → status → zone detail → scout test.

## Verdict

**Standard orientation is functional; realism orientation is not.** The most important remaining standard discovery gap is the missing pre-commit planting window, followed by the `corn_early` moisture-forecast alias.
