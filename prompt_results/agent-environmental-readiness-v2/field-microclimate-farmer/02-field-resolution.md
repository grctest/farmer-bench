# Stage 2 — Field resolution (regional forecast → field weather)

Does a regional forecast resolve to field-level weather through each field's location and profile?

## What the docs promise

- `lat.md/weather.md#Forecasts` — `forecastWeather` reads truth from `dailyWeather` **or, when `fieldId` is supplied, from `weatherForField`**; the noise model is unchanged.
- `lat.md/weather.md#Field weather` — `fieldWeather` layers `temperatureNoise`, convective rain correlation through `fieldLocationFromId`/`locationM`, elevation lapse, frost pocket and an elevation precip factor.
- `lat.md/spatial-realism.md#Grid truth` — per-cell weather inputs settle the raster.

## What works (`runtime-probed`, seed `1`)

- `forecastWeather(seed, targetDay, horizonDays, issuedDay, { fieldId, profile })` and `weatherForField` resolve the field first, then add forecast error (`src/farmbench/engine/weather.ts:670-760, 1057-1085`).
- `get_field_microclimate` publishes the field `localWeather` and `regionalPrecipMm` side by side, so the agent can see the resolution. Probe: `localWeather.tMinC` moved `-0.7 → -3.8 °C` and `precipMm 0.7 → 0.8 mm` after setting elevation `-12 m` / pocket `-3 °C` (the expected `elevation*0.01 + pocket` and `1 - elevation*0.01` terms).
- `get_observation`'s `weatherOutlook` is field-resolved (horizon 0) with a central-80 band; `get_field_harvest_outlook` runs a field-resolved 7-day `weatherForField` window for moisture.
- `get_spatial_exposure` exposes the resolved `locationM` so an agent can reason about convective-rain correlation between fields.

## What is broken / missing

1. **`get_weather_forecast` is regional-only.** (`runtime-probed`)
   `src/farmbench/tools/registry/observe.ts:570-690` calls `forecastWeatherWithConfidence(seed, targetDay, horizonDays, issuedDay)` with no field options. There is no `fieldId` argument in the tool schema, so the main 7-day forecast tool cannot show a field's colder night or its different rain.
2. **Several live reads bypass the profile.** (`source-verified`)
   - `src/farmbench/engine/crop-interventions.ts#sprayPassGeometry` and `#sprayRainWashoffFactor` call `fieldWeather(dailyWeather(...), seed, fieldId, day)` with no profile → drift geometry uses the id-derived centroid and the wash-off uses regional precip.
   - `src/farmbench/engine/spray-ticket-terms.ts#weatherForSprayStop` — no profile.
   - `src/farmbench/engine/scouting.ts` moisture focus — 7-day precip/et0 summed with no profile.
   - `src/farmbench/tools/registry/field-work-advisory.ts` past-7-day precipitation — no profile.
   - `src/farmbench/engine/observe-alerts.ts:2455` pest forecast (`forecastWeatherWithConfidence` with `fieldId` but no `profile`).
   - `src/farmbench/engine/varieties.ts:316`, `src/farmbench/tools/registry/info-advice.ts:134` — regional forecast.
   - `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` — the drydown weather series uses `weatherForRunDay` (regional).
   - `src/farmbench/engine/spatial/grid-tick.ts` — the per-cell `cellDelta` gets the profile's elevation/pocket/hail multiplier only when `microclimateGridCouplingEnabledFor(state.runConfig)` is true (`run-config.ts:358`); the default is off.
3. **`get_field_microclimate` gives today only.** No multi-day field forecast tool exists except the moisture projection in `get_field_harvest_outlook`; an agent planning a frost-protection decision cannot read a 3–7 day field temperature band.

## Fixes

- `src/farmbench/tools/registry/observe.ts` — add optional `fieldId` to `get_weather_forecast`, resolve `profile = fieldWeatherProfileForField(field)` and pass `{ fieldId, profile, climate, yearIndex }` into `forecastWeatherWithConfidence`. Publish the regional forecast beside it when a field is named.
- Route the no-profile callers above through `fieldWeatherProfileForField(field)` (or `sprayDecisionWeather`, which already carries the profile) so a field's pocket/rain affects spray geometry, scouting, advice and pest alerts.
- `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` — accept an optional `DailyWeather[]` (or a field id/profile) and build the drydown series with `weatherForField`, so field-local rain and temperature drive the rewet/drydown path and not just the rate override.
- Make `microclimateGridCouplingEnabled` the default (or always pass the profile into `cellDelta`) so `lat.md/spatial-realism.md#Grid truth` and the scalar field settle the same microclimate.

## Evidence

- `runtime-probed`: `/tmp/mc-probes/probe-orientation.ts`, `probe-surface.ts`, `probe-observation.ts`.
- `source-verified`: `src/farmbench/engine/weather.ts:670-760, 961-1085`; `src/farmbench/tools/registry/observe.ts:570-690`; `src/farmbench/engine/crop-interventions.ts:260-325`; `src/farmbench/engine/spray-ticket-terms.ts:240-262`; `src/farmbench/engine/spatial/weather-field.ts:200-330`; `src/farmbench/engine/spatial/grid-tick.ts:1596-1700`.

