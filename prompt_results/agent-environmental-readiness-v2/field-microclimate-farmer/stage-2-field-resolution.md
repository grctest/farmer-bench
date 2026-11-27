# Stage 2 — Field resolution (field-microclimate farmer)

**Stage question:** does a regional forecast resolve to field-level weather via each field's location and profile?

Verdict: **Functionally wired, but the profile is neutral.** `weatherForField` correctly composes regional + field weather; with no profile the result is only ID-hash temperature noise and convective-rain correlation.

## What works

- `weatherForField` (`src/farmbench/engine/weather.ts#weatherForField:685-708`) composes `weatherForRunDay` with `fieldWeather(..., profile)`; it is used by `get_field_microclimate` (`observability.ts:1007-1016`) and is the intended single field-resolution helper.
- `fieldWeather` (`weather.ts#fieldWeather:612-668`) derives per-field rain from distance to the seeded convective cell via `convectiveRainCorrelation` (`calibrated-weather.ts`), adds a seeded ±1 °C temperature offset keyed by field id, and applies elevation/frost-pocket offsets when a profile is present (`:643-658`).
- `settleFieldWeatherAndSoil` (`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil:34-67`) resolves the profile and local weather on every agronomy tick, so field weather reaches soil flux, GDD and quality.
- `cellWeatherInputs` / `hailSwathForDay` (`src/farmbench/engine/spatial/weather-field.ts:64,140`) are live in the realism grid tick (`src/farmbench/engine/spatial/grid-tick.ts:547,577-...`) for per-cell weather.

## What is broken / missing

1. **Profile always neutral (Critical).** `fieldWeatherProfileForField` returns zeros/1 (Stage 1); the `if (profile !== undefined)` branch in `fieldWeather:643-658` always executes with zero elevation and pocket, so the documented "ridges warmer/drier, pockets colder/wetter" physics never produces a differential.
2. **`cellWeatherInputs` is `realism_v1`-only (Medium-High).** The grid tick is gated by `gridTickEnabled` (`spatial/grid-tick.ts`), so the standard ruleset has no per-cell truth; the persona's standard run has only whole-field weather.
3. **Forecast reads are regional (Medium).** `get_weather_forecast` builds from `dailyWeather`/`forecastWeather` (`weather.ts#forecastWeather:491`) and does not accept a field-resolved path into `weatherForField`; `get_field_microclimate` is the only field-local weather read, and it reports *today*, not a forecast.

## How to fix

- Populate profiles (Stage 1) so `fieldWeather`'s profile branch yields real differences; add a two-field assertion that local tMin/precip differ beyond ID noise.
- Add a `fieldId` argument to the forecast tool that delegates to `weatherForField` for each forecast day.
- Optionally enable a lightweight cell-weather seam in `standard` (without rasters) for the persona's per-field lens.

Cross-refs: [[lat.md/weather#Field weather]], [[lat.md/weather#Forecasts]], [[lat.md/spatial-realism#Grid truth]].
