# Stage 2 — Weather interval

## Question

Does `forecastWeatherWithConfidence` produce real, horizon-dependent intervals that age toward the realized day, and is it consumed through a live tool?

## Intended contract (docs)

`lat.md/weather.md#Forecasts` (lines 15–17) says forecasts carry intervals and confidence and that `forecastWeatherWithConfidence` generates "skill-limited outlooks". `lat.md/weather.md#Daily weather` (lines 9–11) establishes `dailyWeather` as the seeded truth against which a forecast can be judged.

## What works

- The helper is real and deterministic. `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence:493-523` calls `#forecastWeather:437` for a noisy point forecast and builds seven intervals from `#forecastInterval:1214-1227` using `CENTRAL_80_Z`.
- Width genuinely ages toward realization: `forecastErrorScale` at `weather.ts:1211-1213` is `0.05 + 0.12 * horizonDays`. Observed `tMaxC` half-widths for day 200 at `--seed 1`: **0.3 °C at h0, 1.1 at h1, 2.6 at h3, 5.7 at h7**. The realized `tMaxC = 25.3 °C` lay inside p10–p90 at all four horizons.
- There is a live caller chain to an agent tool: `src/farmbench/tools/registry/observe.ts#get_weather_forecast:412` → line 455 `forecastWeatherWithConfidence(seed, targetDay, horizonDays, state.clock.day)` → `weather.ts:493`. The `--seed 1` dispatcher probe `get_weather_forecast {days:3}` returned `ok:true` with three daily forecasts, each carrying seven confidence variables (`tMinC, tMaxC, precipMm, et0Mm, solarMj, windMs, relativeHumidityPct`).
- Sensor fidelity reaches this path: `observe.ts:448-451` derives `weatherSensorMultiplier` from installed sensors and narrows each interval at lines 462–484.

## What is broken or missing for an AI agent

- **Installing a weather station produces inverted intervals.** The `tighten` helper at `observe.ts:462-484` recomputes `p10: Math.max(0, p50 - half)` but leaves `p90` unclamped, and applies the same zero floor to temperature. Probe after `buy_sensor farm_weather_station` and 29 days: target day 31 `tMin` point **−3.7**, `p10 = 0`, `p90 = −3.15` — p10 exceeds p90. Two of seven forecast rows were corrupted. The raw helper for day 30 at h1 correctly returns p10 −2.9 and p90 −0.7, so the inversion is introduced by the tool-layer tightening, not by the weather model. This is finding [F3](findings-and-fixes.md#f3-high).
- **The "central 80%" label is not calibrated.** The half-widths come from a fixed normal-theory multiplier and an arbitrary sd scale (5 °C, 20 mm, 30 %RH). No code compares p10/p90 to realized weather; the only scoring path (`forecastCalibrationReport`) scores submitted point values. Probe evidence: intervals happened to contain day 200's actual at all four horizons, but that coverage is never asserted anywhere. Finding [F5](findings-and-fixes.md#f5-medium).
- **Sensor tightening silently omits `relativeHumidityPct`.** The forecast produces that interval (`weather.ts:516-520`, and the tool probe lists it), but the tightening map at `observe.ts:476-483` covers only six variables, so a paid weather station never tightens RH. Finding [F10](findings-and-fixes.md#f10-low).

## Fix

1. Make tightening domain-aware: keep temperature unbounded below, clamp only non-negative variables, and guarantee `p10 <= p50 <= p90` (e.g. clamp p90 up when a floor is applied, or scale the half-width without a floor). Add an invariant assertion in the tool handler.
2. Add `relativeHumidityPct` to the tightening map.
3. Record interval coverage per variable and horizon in the calibration report so "central 80%" becomes a measurable claim (F5).

## Evidence citations

`src/farmbench/engine/weather.ts#forecastWeatherWithConfidence:493`, `#forecastWeather:437`, `#forecastInterval:1214`, `#forecastErrorScale:1209`; `src/farmbench/tools/registry/observe.ts#get_weather_forecast:412`, lines 448–484; `--seed 1` probe fields `INTERVALS`, `ACTUAL_DAY200`, `GET_WEATHER_FORECAST`, `SENSOR_FORECAST`, `RAW_INTERVAL_NO_SENSOR`.
