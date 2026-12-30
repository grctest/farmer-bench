# 06 — Forecast confidence

Question: does `forecastWeatherWithConfidence` narrow its confidence bands from the owned sensor?

## Contract

`lat.md/weather.md#Forecasts` (`lat.md/weather.md:17,21`) defines `WeatherForecast`/`ForecastInterval`, `forecastWeatherWithConfidence` with p10/p50/p90 via `CENTRAL_80_Z`, and says `tightenForecastInterval` narrows a band by a sensor scale factor without clipping a negative temperature p10 to zero. It also says the observation publishes the band rather than a bare point, backing `weatherOutlook`, the bounded weather-block `forecastOutlook` and the field spray verdict.

## Code path (`source-verified`)

- `forecastWeatherWithConfidence` (`src/farmbench/engine/weather.ts:757`) takes seed/targetDay/horizonDays/issuedDay/field — it has **no** sensor parameter; the band narrowing is applied by the caller through `tightenForecastInterval` (`src/farmbench/engine/weather.ts:1853`).
- `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts:557`) computes `weatherSensorMultiplier(info?.sensors, current)` at `:611` and applies `tightenForecastInterval` to every confidence band at `:633-646`, then coarsens for the free tier (`coarsenForecastInterval`, `:130-140`).
- Observation projections use `forecastBandDay` (`src/farmbench/engine/observe-alerts.ts:2426`) → `publishedForecastBand` (`:2406`) → raw `forecastWeatherWithConfidence`, with no sensor tightening: `weatherOutlook` (`src/farmbench/engine/observe-views.ts:5897-5929`), weather `forecastOutlook` (`:3435-3448`), field spray `forecastBand` (`:5847-5857`). The alert builder also calls `forecastWeatherWithConfidence` directly (`src/farmbench/engine/observe-alerts.ts:2455,2529`).
- Weather advice `get_advice` also applies the sensor multiplier (`src/farmbench/tools/registry/info-advice.ts:579`), but is blocked by F-01 (see [05-advice-fidelity.md](05-advice-fidelity.md)).

## Fixed-seed runtime evidence (`--seed 1`)

`probes/probe-sensor-ab.seed1.out` → `forecast` (fresh run, buy `farm_weather_station`, `65000c`):

| Surface | Before purchase | After purchase |
|---|---|---|
| `get_weather_forecast` day 2 `tMaxC` | `p10 10.4 / p50 12.6 / p90 14.8` | `p10 11.5 / p50 12.6 / p90 13.7` |
| `get_weather_forecast` day 2 `tMinC` | `-0.2 / 2 / 4.2` | `0.9 / 2 / 3.1` |
| `get_weather_forecast` day 2 `precipMm` | `0 / 2 / 8.4` | `0 / 2 / 5.2` |
| `get_observation` day 2 `weather.forecastOutlook[0].tMaxC` | `11.5 / 12.6 / 13.7` | `11.5 / 12.6 / 13.7` (unchanged) |
| `get_observation` field 0 `weatherOutlook.forecast.band.tMaxC` | — | `11.8 / 12.1 / 12.4` (raw) |

The `get_weather_forecast` band halves when the station is owned. The observation's `forecastOutlook` already published the raw band (width 2.2) and does not change when the station is owned, so the two public forecast surfaces disagree after purchase. Because the field spray verdict's `forecastBand` comes from the same un-tightened `forecastBandDay`, the owned weather station does not tighten the published band attached to the spray decision.

## Gap (F-02)

The sensor tightening is implemented only in the `get_weather_forecast` handler; the observation/document/alert surfaces that the docs name as publishing the band bypass it. Evidence: `runtime-probed` above and `source-verified` call graph (`observe.ts:611-646` vs `observe-alerts.ts:2406-2440`).

## Verdict

**Partial.** `get_weather_forecast` narrows confidence bands from an owned weather station exactly as intended. `forecastWeatherWithConfidence` itself is not sensor-aware by design; the caller wiring is incomplete, so observation-published bands ignore the owned sensor.
