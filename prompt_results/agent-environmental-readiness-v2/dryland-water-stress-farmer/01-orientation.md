# 01 — Orientation

## Scope

`get_field_status` and `get_climate`: does the agent see soil water content, recent rainfall, ET demand, and the forecast dry spell?

## What works

- **Soil water and rainfall.** `get_field_status` returns `soilWaterMm`, `waterFilledPoreSpace`, `rainMmLast24h`, `rainMmLast48h`, `seasonPrecipMm` (`src/farmbench/tools/registry/observability.ts` order for `get_field_status`; projection in `src/farmbench/engine/observe.ts#buildObservation`). Seed-1 probe day 1 returned `soilWaterMm: 140` (loam, FC 200, WP 80) and `rainMmLast24h: 0`. Over the probe year the same read tracked soil water down to the wilting point (80) and back up after a 56 mm rain day.
- **Forecast.** `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts`) requires `days` in 1..7 and returns per-day `precipMm` and `et0Mm` point values with p10/p50/p90 confidence bands. A 7-day seed-1 forecast returned `et0Mm` 2.7–3.5 mm/day and a 0 mm precipitation day inside the horizon, so an agent can read a dry spell before it lands.
- **Climate regime.** `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`) returns the persisted regime + definition once the climate system has ticked.
- **Water budget read.** `get_field_status.fieldWaterBudget` publishes `rightsMl`, `usedMl`, `wellCapacityLpm`, `winterisation` and the drought-curtailed capacity.

## What is broken or missing

1. **Drought diagnostics never surface for a zoned crop (the default).** On seed 1 F-001 (2 zones) when the zone corn stand reached flowering: `get_field_status` returned `crop: null`, `waterStressKyStage: null`, `etDeficitFactor: null`, `waterStressKy: undefined`, while the zones array showed `Z-01/Z-02: {cropId:"corn", stage:"flowering"}`. `src/farmbench/engine/observe.ts#buildObservation` sources `waterStressKy*`/`etDeficitFactor` from `source.cropStand` (field-level), which is undefined because `plant_field` commits the stand to `field.zones[].cropStand` (`src/farmbench/engine/scheduler/index.ts#applyZoneDECommit`). `get_zone_detail` exposes only `cropId/stage/yieldPotentialPct/pestLevel`; `get_observation` zones add `standStage/gddAccrued/gddTarget` but no water/ET fields.
2. **ET demand is not on the field weather read.** `get_field_microclimate` (the `get_field_weather` alias in `src/farmbench/tools/input-schema-fallbacks.ts`) returns `localWeather: {tMinC, tMaxC, precipMm, windMs}` and `regionalPrecipMm` but omits `et0Mm`. ET demand is only reachable via `get_observation.weather` or `get_weather_forecast`.
3. **`get_climate` is empty on day 1 before the first tick.** Seed-1 day-1 morning returned `{regime:null, history:[], definition:null}`; after the first `end_phase` it returned `climate-normal` (neutral). `scenario.ts#buildStartingState` never seeds `state.climate`; only `weather.ts#createClimateSystem` writes it. This contradicts `lat.md/weather.md#Climate regimes` ("year zero reports a real regime instead of neutral").
4. **The water-stress alert is unreachable and wrongly worded.** `src/farmbench/engine/observe-alerts.ts` raises `crop:water_stress:<field>` only when `field.cropStand.etDeficitFactor < 0.85` — never true on a zoned field. It also says "check irrigation" and tags `advisoryOnly: true` even though the live settlement path is `WATER_STRESS_KY`; the `enablingTool` is `get_soil_report`, which rejects a `fieldId` argument (`VALIDATION_ERROR`) and reports a soil test, not water.

## Runtime evidence (seed 1)

| Read | Observed |
|---|---|
| `get_field_status` day 1 | `soilWaterMm: 140`, `rainMmLast24h: 0`, `crop: null`, `waterStressKyStage: null`, `etDeficitFactor: null` |
| `get_field_status`, zones flowering | field-level water fields `null`; `zones` only `cropId/stage/yieldPotentialPct` |
| `get_weather_forecast {days:7}` | `et0Mm` + `precipMm` p10/p50/p90 per day |
| `get_climate` day 1 morning | `{regime:null,history:[],definition:null}` |
| `get_climate` after `end_phase` | `climate-normal` (neutral), `severity: 0.775` |
| `get_field_microclimate` | no `et0Mm` |

## How to fix

- Publish per-zone stand diagnostics: in `src/farmbench/engine/observe.ts#buildObservation` (zone mapping) and `src/farmbench/tools/registry/observability.ts` (`get_field_status` zones), call `waterStressKyDiagnostics({cropId, stage})` per zone and read the zone stand's `waterStressKyStage` / `etDeficitFactor`; include `etDeficitFactor`, `waterStressKy`, `waterStressKyStage`, `etDemandMm`, `etActualMm`.
- Add `et0Mm`, `solarMj`, `relativeHumidityPct` to the `get_field_microclimate` row (`observe-views.ts#weatherView` already computes them).
- Seed `state.climate` in `scenario.ts#buildStartingState`/`createRun` with `advanceClimateState({enabledExtremePack}, clock, seed, catalog, variableRegimeEnabled)`, or resolve a read-side regime in the `get_climate` handler when `state.climate` is absent.
- Reword the water-stress alert, set `advisoryOnly: false`, point `enablingTool` at `get_field_status`/`get_zone_detail`, and branch the message for rainfed vs irrigated runs.

## Evidence classes

`source-verified`, `runtime-probed` (seed-1 orientation probe), `artifact` (scripted baseline climate-neutral seed-1 attempt).

