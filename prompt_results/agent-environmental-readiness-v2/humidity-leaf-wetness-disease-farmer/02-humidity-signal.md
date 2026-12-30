# Stage 2 — Humidity signal

Question: does the daily record carry a real relative humidity distinct from a neutral default that drives wetness?

## Evidence

- `runtime-probed` (seed `1`, days 1–365 via `dailyWeather`):
  - `relativeHumidityPct` min **46.6**, max **86.8**, mean **67.9**.
  - **214 distinct values**; only **2 days** equal the neutral fallback `65`.
  - rain days show the designed wet-day bump (e.g. day 1: 82.7% at 2.2 mm; day 4: 71.1% at 5.6 mm); dry days vary with diurnal range and temperature (day 2: 63.6%, day 3: 71.2%, day 5: 70.3%).
- `source-verified`:
  - `src/farmbench/engine/weather.ts#relativeHumidityForDay` (line 558) is a seeded function of `tMinC`, `tMaxC`, `precipMm` with a `weather`/`humidity` RNG coordinate; clamp `[30, 98]`; weather.ts comment marks it as a provisional diurnal model pending M13-10.
  - `src/farmbench/engine/weather.ts#NEUTRAL_RELATIVE_HUMIDITY_PCT = 65` (line 179) is only a legacy fallback; `relativeHumidityForDay` never reads it.
  - `dailyWeather` (line 460) fills `relativeHumidityPct` for every generated day, and `validateDailyWeather` (line 624) bounds it.
  - `weatherForStateRead` is the regime-aware resolver; `buildObservationContext` uses it (`observe-views.ts#buildObservationContext` ≈6970) so the observation weather is regime-aware.
  - `fieldWeather` (line 961) spreads the regional `relativeHumidityPct` into field weather while perturbing local temperature and precipitation — local humidity is not recomputed.
  - `pestForecastAlerts` (`observe-alerts.ts#pestForecastAlerts` 2445) and `greenhouseDiseaseFactorForDay` call raw `dailyWeather(seed, day)`, ignoring the climate regime.

- `source-verified` docs: `lat.md/weather.md#Daily weather` (humidity generated per day; Ames anchor; Markov wet/dry states) and `lat.md/weather.md#Forecasts`.

## What works

- The humidity field is genuinely seeded, variable and non-default: it changes with temperature, diurnal range, rain and an anomaly term.
- Observation reads thread the regime-aware weather resolver, so the agent's daily humidity matches what settlement uses.
- Rain also sets `isWetDay`, `pWetTomorrow`, seasonal state and `wetStreakDays`, so humidity and wetness are part of one coherent weather record.

## What is broken / missing for an agent

1. **Humidity is not visible on `get_field_status` or `get_field_microclimate`** (see Stage 1). The agent must read it from the top-level observation or the forecast.
2. **Forecast confidence bands omit humidity** (`get_weather_forecast` point only), so the agent cannot see a humidity band with the same contract as temperature/precip.
3. **`pestForecastAlerts` and `greenhouseDiseaseFactorForDay` ignore climate regime** because they call `dailyWeather` rather than `weatherForStateRead`. A wet-regime year will be forecast at the neutral humidity.
4. The humidity generator is explicitly a **provisional diurnal model** (`weather.ts` comment); calibration is not claimed.

## How to fix

- `src/farmbench/engine/weather.ts#fieldWeather`: derive local humidity from the perturbed local temperature/precip (or document it as regional), so field-local wetness sees field-local air.
- `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` and `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactorForDay`: accept the state climate (or the resolved `weatherForRead` day) and thread it through.
- `src/farmbench/tools/registry/observability.ts` and `observe.ts`: surface `relativeHumidityPct` in the field status, microclimate and forecast confidence bands.

## Verdict for the stage

**Works.** Humidity is a real, variable, non-neutral input. The gaps are observation surfacing and regime-awareness in two helpers.
