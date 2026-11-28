# Stage 6 — Forecast confidence

An owned weather station narrows forecast confidence bands in the observation view. **Works.** [runtime-probed] [source-verified]

- `observe.ts` computes `sensorMultiplier = weatherSensorMultiplier(info.sensors, current)` and passes it to `tightenForecastInterval` for `tMaxC/tMinC` and bounded variables (`src/farmbench/tools/registry/observe.ts:504-553`). Helper: `src/farmbench/engine/weather.ts:1421`.
- Probe: `forecastWeatherWithConfidence('1',10,3,7).confidence.tMaxC = {p10:2.4,p50:5,p90:7.6}`; `tightenForecastInterval(band, 1)` unchanged; `tightenForecastInterval(band, 0.5)` → `{p10:3.7,p50:5,p90:6.3}`; `weatherSensorMultiplier([farm_weather_station]) = 0.5` → same narrowing. [runtime-probed]
- Design intent: `lat.md/weather.md#Forecasts` — "tightenForecastInterval narrows a band by a sensor scale factor". [committed-artifact]

Verdict: confidence bands respond to ownership and reach the agent's observation.
