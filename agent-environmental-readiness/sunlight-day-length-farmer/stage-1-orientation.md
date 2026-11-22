# Stage 1 — Orientation

Before committing to a light-paced plan, the agent needs to see daily solar radiation, day length, GDD progress and per-crop base temperatures. The read surface is only partly healthy: field, weather-forecast and climate reads are live, but **none of the light/thermal inputs the persona needs are observable**, and the one GDD number that *is* shown is not the one that drives development. [[lat.md/tool-catalog#Observation and memory]] [[lat.md/tools#Observations]]

## What works

- `get_field_status` is a live, phase-agnostic read (`src/farmbench/tools/registry/observability.ts:91-99`, domain `observe`, `phase: '*'`), paginated at 25 rows, with optional per-zone rows. `get_observation`/`buildObservation` publishes each field's `id`, `acres`, `trafficable`, `soilWaterMm`, `soilTemperatureC`, `gddAccrued` and crop `id`/`stage` (`src/farmbench/engine/observe.ts#buildObservation:667-706`; `FieldObservation` at `:173-190`). [[lat.md/crops#Soil]]
- `get_weather_forecast` is registered (`src/farmbench/tools/registry/observe.ts`, per [[lat.md/weather#Forecasts]]) and returns `forecastWeatherWithConfidence` intervals including a `solarMj` band (`src/farmbench/engine/weather.ts:289-317`); the generator is `forecastWeather` at `:233-286`. So the agent *can* read a forecast solar-radiation number — it just cannot act on it (F-01).
- `get_climate` is a live read-only tool (`src/farmbench/tools/registry/advanced-systems.ts:1614-1645`) returning the active regime, bounded history, catalog definition and last update; [[lat.md/weather#Climate regimes]] documents the regime system. Note that regime is `null` in neutral year zero, so a single-season run sees an empty climate view.
- `get_crop_guide` publishes stages and a GDD target per crop (`src/farmbench/tools/registry/observability.ts:1017-1079`), sourced from the separate `ZONE_GDD_TARGETS` table rather than the catalog GDD row.

## What is broken or missing for an AI agent

- **F-01 — no solar-radiation signal reaches development.** `DailyWeather.solarMj` exists (`src/farmbench/engine/weather.ts:24-41`) and is generated at `:128`, but no engine system consumes it (caller trace: only `:210` validation and `:277,308` forecast). The agent can read a solar number yet solar radiation cannot pace anything. [[lat.md/weather#Daily weather]]
- **F-04/F-06 — no day length, latitude, GDD target, base temperature, vernalization or photoperiod in any observation.** `FieldObservation` (`:173-190`) has no such fields; `buildObservation`'s alert sources (`:885-1338`) contain no light/thermal alert. `get_climate` (`:1614-1645`) exposes no latitude/day length/solar. The day-length model's latitude is a hardcoded `DAYLIGHT_LATITUDE_DEG = 42` (`src/farmbench/engine/agronomy.ts:130`) that the agent never sees, distinct from `AMES_ANCHOR.latitudeDeg = 42.03` (`calibrated-weather.ts:19`).
- **F-07 — the exposed GDD is the wrong accumulator.** The observed `gddAccrued` (`observe.ts:679`) copies `field.gddAccrued` (`agronomy.ts:860`), which accrues even on bare fields (`agronomy.ts:775-778`) and is not reset at annual planting (`crop-completion.ts:706-729`) or harvest (`:1123-1140`). The stand GDD that actually drives `stageForGdd` is `stand.gddAccrued` (`phenology.ts:290-295`) and is reset by `createCropStand` (`phenology.ts:140-185`). An agent tracking the observed number tracks a divergent value. [[lat.md/crops#Crop development]]
- The schema fallbacks (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:240-247`, `ALL_TOOL_ARG_KEYS:105-107`, plus `input-schema-fallbacks.json`) merge broad generic keys into every generated tool, but there is no `gdd`/`day_length`/`solar`/`vernalization` argument and no read tool that returns them — no enabling tool exists for any light/thermal gate. [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

- Add `dayLengthHours`, `solarMj`, `latitudeDeg`, `gddTarget`, `gddFraction`, `baseTempC`, `upperTempC`, `vernalizationProgress` and `photoperiodFactor` to `FieldObservation` (`observe.ts:173-190`) and populate them in the builder (`:672-706`) from `dayLengthHours(day, DAYLIGHT_LATITUDE_DEG)`, `weatherForRunDay(...).solarMj` and the crop stand. Expose the same via `get_field_status`.
- Point the day-length latitude at `AMES_ANCHOR.latitudeDeg` (or a field-location-derived value) instead of the separate `DAYLIGHT_LATITUDE_DEG` constant, so orientation reflects the calibrated anchor. [[lat.md/weather#Daily weather]]
- Surface **stand** GDD (and target/fraction) rather than the bare-field accumulator, or reset `field.gddAccrued` at planting/harvest so the two agree; add a regression test asserting observed GDD equals stand GDD after a planting.

## Evidence

Source-verified: `observability.ts:91-99,1017-1079`; `advanced-systems.ts:1614-1645`; `observe.ts:173-190,667-706,885-1338`; `weather.ts:24-41,128,233-317`; `agronomy.ts:130,775-778,860`; `phenology.ts:140-185,290-295`; `crop-completion.ts:706-729,1123-1140`; `calibrated-weather.ts:17-30`; `input-schema-fallbacks.ts:105-107,240-247`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
