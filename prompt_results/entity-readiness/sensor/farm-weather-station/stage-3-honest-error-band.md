# Stage 3 — Honest error band

Scope: `weatherSensorMultiplier` and `sensorResidualCents` tighten the published weather/forecast band from the station's accuracy, never from the hidden weather draw.

Evidence class: **source-verified** (2026-12-29; seed 1 declared, `realism_v1`, standard opening, 365-day horizon, `full` observability). No dispatcher or live-run probe.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | PASS | `weatherSensorMultiplier` (`info-sensors.ts:252-258`) reads the catalog `noiseMultiplier`; `sensorResidualCents` (`info-sensors.ts:272-283`) maps `weather_station` → `farm_weather_station` (65,000¢); `get_sensors` publishes the per-device multiplier and the catalogue | source-verified |
| Reachable | PASS | The multiplier is called from `get_weather_forecast` (`tools/registry/observe.ts:611`), weather `get_advice` (`tools/registry/info-advice.ts:579`), imagery (`engine/imagery.ts:171`), and the observation's `sensorCoverage` block (`engine/observe.ts:5686`) | source-verified |
| Executed | PASS | `get_weather_forecast` applies `tightenForecastInterval(interval, sensorMultiplier)` (and a 0 floor for bounded variables) to every confidence interval before coarsening for free readers (`observe.ts:633-674`); `get_advice` folds it into `fidelityMultiplier` (`info-advice.ts:577-600`); imagery scales its noise by it (`imagery.ts:171-178`) | source-verified |
| Effective | PARTIAL | The explicit forecast/advice/imagery surfaces narrow by the 0.5 published multiplier, but the observation's `forecastOutlook`, per-field `weatherOutlook.band` and spray `forecastBand` call `forecastBandDay`/`publishedForecastBand` with no multiplier (`observe-views.ts:3435, 5847, 5940`) — WST-04 | source-verified |
| Observable and recoverable | PASS | `get_sensors` returns `noiseMultiplier: 0.5` and expiry; observation carries `sensorCoverage.weatherNoiseMultiplier`; `SENSOR_DRIFT_DUE` names `recalibrate_sensor` | source-verified |
| Settled and durable | PASS | The band is derived from the persisted `InstalledSensor` (catalog multiplier + expiry), not from a run draw; expiry removes the device via `activeSensors` (`info-sensors.ts:174-187`), which calls `infoNotExpired` (`info-state.ts:342`) | source-verified |
| Repeatable and economical | PARTIAL | Station drift is accrued on the other seam and recalibration is priced, yet `weatherSensorMultiplier` cannot see drift (`info-sensors.ts:252` over `InstalledSensor`), so the paid recovery never moves a weather band — WST-05 | source-verified |

## Trace

- **Band authority** — `weatherSensorMultiplier(sensors, current)` → `sensorNoiseMultiplier(sensors, ['weather_station'], null, current)` (`info-sensors.ts:252`, `:203`). `sensorNoiseMultiplier` multiplies each active matching sensor's catalog `noiseMultiplier`, dedupes by `sensorId:fieldId`, and clamps the product to `[0.15, 1]`. With one `farm_weather_station` the multiplier is exactly `0.5`; it never consults a weather draw or hidden state.
- **Forecast tightening** — `get_weather_forecast` calls `forecastWeatherWithConfidence` then `tightenForecastInterval(interval, sensorMultiplier)` for temperatures and with a 0 floor for precipitation/et0/solar/wind (`tools/registry/observe.ts:630-650`). The engine's `tightenForecastInterval` (`engine/weather.ts`) scales the p10/p90 distance from p50 without clipping negative temperatures. Free readers get the tightened band coarsened by `FREE_FORECAST_BAND_SCALE`; premium readers see it as-is.
- **Advice** — `get_advice` chooses `weatherSensorMultiplier(info.sensors, current)` for weather topics and a `marketSensorMultiplier` for price topics (`info-advice.ts:577-583`). The sensor factor multiplies the subscription, source-quality and knowledge-flag factors (`info-advice.ts:592-602`), so the noisier/cleaner band is consistent across all advice sources.
- **Imagery** — `noiseScale = profile.baseNoise * (1 + profile.cloudRisk) * sensorMultiplier` (`imagery.ts:171-178`), and `confidence = clamp(1 - noiseScale * 2, 0.1, 1)`. A station halves the imagery noise scale.
- **Residual valuation** — `sensorResidualCents('weather_station')` looks up `catalogId.weather_station = 'farm_weather_station'` and returns `sensorDefinition('farm_weather_station').costCents = 65_000` (`info-sensors.ts:272-283`). It is the fallback in `sensorCapitalCents` when a catalog row is missing (`scoring.ts:389-406`), and it is never above the paid price.
- **Factual observation path gap (WST-04)** — `observe-views.ts` builds three published forecast bands without importing or applying `weatherSensorMultiplier`:
  - weather block `forecastOutlook` via `forecastBandDay(...)` (`observe-views.ts:3435-3450`);
  - per-field spray verdict `forecastBand` via `forecastBandDay(...)` (`observe-views.ts:5847-5862`);
  - per-field `weatherOutlook.band` via `publishedForecastBand(forecast)` (`observe-views.ts:5940`).
  `forecastBandDay` and `publishedForecastBand` (`engine/observe-alerts.ts:2406-2441`) delegate to `forecastWeatherWithConfidence` with no sensor scale. The prompt built by `buildDayPrompt` (`providers/prompt.ts:511-620`) renders this observation, so the station's claimed observation-level improvement is absent where the agent actually reads forecasts daily.
- **Drift seam (WST-05)** — `advanceSensorDriftNight` (`sensor-irrigation.ts:106-160`) accrues `drift` on `state.sensors` for kinds including `weather_station` and emits `SENSOR_DRIFT_DUE` naming `recalibrate_sensor`. `recalibrateSensor` (`sensor-irrigation.ts:355-430`) prices the recovery at 3,500¢. But `weatherSensorMultiplier` reads `infoNetwork.sensors` (`InstalledSensor` records with no `drift` field), while `moistureNoiseMultiplier` (`sensor-irrigation.ts:229-259`) reads `state.sensors` and consumes drift. The result is that a station's weather forecast band never widens with age, yet the agent is told the station drifted and offered a paid recalibration. The irrigation advice band is the only band that consumes station drift (it applies the null-field station to every field).

## Source-derived arithmetic (README seed declaration only; no run)

| Quantity | Value | Basis |
|---|---|---|
| Station catalog `noiseMultiplier` | 0.5 | `SENSOR_CATALOG` row |
| Combined multiplier with one station | 0.5 (clamped ≥0.15) | `sensorNoiseMultiplier` |
| `weatherSensorMultiplier` before/after station | 1.0 → 0.5 | `info-sensors.ts:252` |
| Forecast interval half-width | ×0.5 on `get_weather_forecast`, `get_advice` weather, imagery | `tightenForecastInterval`, `fidelityMultiplier`, `noiseScale` |
| Forecast interval half-width inside `get_observation`/day prompt | unchanged (×1.0) | `observe-views.ts` calls without sensor — WST-04 |
| Terminal NAV carrying value while live | 65,000¢ until `installedAt + 3,650 days` | `sensorCapitalCents` |

## Stage verdict

**Partially functional.** The band arithmetic is honest — derived from the catalog accuracy and never from the hidden weather draw — and it is live on the explicit forecast, advice and imagery tools. It is not applied to the published observation/prompt forecast bands (WST-04), and the station's drift/recalibration loop is disconnected from the weather band (WST-05).

