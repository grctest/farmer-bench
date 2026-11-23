# Stage 6 — Forecast confidence

Do confidence bands narrow from the owned sensor, and does the named helper do it?

## Intent (docs)

`lat.md/weather.md#Forecasts`: `forecastWeatherWithConfidence` generates "skill-limited outlooks" with `ForecastInterval` confidence bands; `lat.md/information-programs.md#Sensors and subscriptions` says sensors reduce noise on weather signals; the weather-station catalog entry promises "improves weather advice and moisture scouting."

## Reality (code + probe)

**The helper itself is sensor-agnostic.** `src/farmbench/engine/weather.ts:495-523` `forecastWeatherWithConfidence(seed, targetDay, horizonDays, issuedDay = targetDay - horizonDays)`: every `confidence` half-width is `forecastErrorScale(horizonDays) * {5,20,30}` etc. There is no sensor, multiplier, or `InstalledSensor` parameter. Probe: `forecastWeatherWithConfidence.length === 3` and the direct call at `seed '1', targetDay 2, horizonDays 1` returns `tMaxC {p10:11.5,p50:12.6,p90:13.7}` — width 2.2 — regardless of ownership. Its only live caller is `src/farmbench/tools/registry/observe.ts:455`.

**Narrowing is done by the tool wrapper, and it works.** `get_weather_forecast` (`observe.ts:412-494`) computes `weatherSensorMultiplier(info?.sensors, clock)` at `:448` and, when `< 1`, re-scales every band half-width by that multiplier at `:461-484` (`tighten()`). A/B (`--seed 1`, `days:1`):

| Arm | `tMaxC` p10 / p50 / p90 | width |
|---|---|---|
| No purchase | 11.5 / 12.6 / 13.7 | 2.2 |
| After `farm_weather_station` | 12.05 / 12.6 / 13.15 | 1.1 (`× 0.5`) |

The point forecast is unchanged; only the confidence interval contracts, which is the correct semantics. The chain `weatherSensorMultiplier ← info-sensors.ts#sensorNoiseMultiplier ← info.sensors` is live (stage 4), so the owned sensor genuinely narrows the bands an agent sees.

**The bands do not reach a decision.** `get_weather_forecast` is a read-only observation tool. Its bands are displayed to the model; no settlement, work-order gate, or scoring path consumes them. `submit_forecast` / `get_forecast_calibration` (`src/farmbench/tools/registry/info-economy.ts:1008,1113`) record and grade forecast submissions for calibration evidence, not for farm decisions. That is consistent with `lat.md/weather.md#Forecasts` being an advisory contract, but it means the "confidence" improvement is informational only.

## Verdict

Works observationally: the tool narrows the confidence bands exactly by the owned weather station's multiplier, with a real A/B difference. Broken for the named contract: `forecastWeatherWithConfidence` itself has no sensor input, so reading the docs one would conclude the helper tightens bands from ownership when it cannot; the behavior lives in an unadvertised wrapper. Bands are advisory-only and never gate a work order. See finding F6.
