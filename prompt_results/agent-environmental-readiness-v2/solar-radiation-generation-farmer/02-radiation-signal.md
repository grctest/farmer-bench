# Radiation signal

## Does sunlight vary, and is the forecast usable?

Yes. `dailyWeather` is a pure function of `(seed, day)` and returns a
`DailyWeather` record with `solarMj`. On seed 1 the raw daily series ranged
from 5.4 to 22.1 MJ/m², with a 365-day mean of 15.20 (anchor 15.3). Across
seeds 1–5 the raw annual totals were 5,549 / 5,615 / 5,558 / 5,575 / 5,559
MJ/m² (±0.6% around the anchor). The live read path adds the year's climate
regime once through `weatherForRunDay`:

| Seed | Year-0 regime | Tool-observed season solar (MJ/m²) |
|---|---|---:|
| 1 | drought | 6,561.5 |
| 2 | neutral | 5,614.7 |
| 3 | drought | 6,590.7 |
| 4 | drought | 6,514.5 |
| 5 | cool | 4,662.5 |

`forecastWeatherWithConfidence` wraps `forecastWeather` with central 80%
intervals. On seed 1, `get_weather_forecast days=7` returned
`targetDay=2` with point solar 9.3 [8.7, 9.9] and `targetDay=3` (horizon 2)
with point 8.1 [6.9, 9.3]. The free plan returns coarse bands; a
`weather_premium` subscription returns the detailed bands. `get_observation`
also publishes `weather.solarMj`, `weather.forecastOutlook` (p10/p50/p90 for
`solarMj`), and `weather.solarAnchorGapMj`.

## What works

- Solar is genuinely seasonal and day-varying (`source-verified`,
  `runtime-probed`); `clearSkySolarMj` is a sine envelope with a seeded cloud
  factor and a `2` MJ/m² floor.
- The regime effect orders radiation as designed: drought 1.15, heat 1.1,
  neutral 1.0, cool 0.85, wet 0.7 (`REGIME_SOLAR_WIND`), applied once by the
  resolver; `dailyWeather` is never given a second solar regime multiplier.
- The forecast is grounded in seeded truth and is not a free oracle. It uses
  `forecastErrorScale = 0.05 + 0.12 * horizonDays`, floors solar at 1 and
  publishes p10/p50/p90 via `forecastInterval`.
- `get_weather_forecast` returns `INVALID_FORECAST_WINDOW` on day 365 instead
  of an empty page, and `WEATHER_SEED_UNAVAILABLE` when no seed is bound.
- `weatherForRunDay` is the single read resolver used by
  `get_enterprise_status` (`energyWeather`) and settlement, so the observed and
  settled day agree.

## What is weak or missing

1. **Solar forecast error is borrowed from the temperature draw.**
   `forecastWeather` computes `solarMj = truth.solarMj + tNoise * 0.3`, where
   `tNoise` is the same normal draw used for temperature; there is no
   independent solar error scale. The resulting p10/p90 band is narrow
   (approximately ±3% at horizon 1, ±10% at horizon 7) and perfectly correlated
   with the temperature band. An agent can use it, but it is not a physically
   calibrated solar forecast uncertainty.
   - Source: `src/farmbench/engine/weather.ts#forecastWeather` (solar line),
     `#forecastWeatherWithConfidence` (`temperatureSd * 0.3`).
2. **No field-specific solar reading in `get_field_status`.** Solar is only on
   `get_observation`/`get_enterprise_status`; the field row does not carry
   `solarMj`, `solarMjToday` or a site id. This is an orientation gap, not a
   missing engine value (`weatherForField` exists).
   - Source: `src/farmbench/tools/registry/observability.ts#getFieldStatus`.
3. **`get_weather_forecast` has no default `days`.** The schema requires
   `days` (1–7); a bare call returns `INVALID_FORECAST_WINDOW`. The prompt does
   not require a default, but the read is less forgiving than other read tools.
   - Source: `src/farmbench/tools/registry/observe.ts#observeToolEntries`
     (`get_weather_forecast`).

## Evidence

- `runtime-probed`: seed 1 daily solar min/max/mean; seeds 1–5 season totals
  and regimes; `get_weather_forecast` p10/p50/p90; `get_observation`
  `weather.solarMj` and `forecastOutlook`.
- `source-verified`: `src/farmbench/engine/weather.ts#dailyWeather`,
  `#DailyWeather`, `#forecastWeather`, `#forecastWeatherWithConfidence`,
  `#weatherForRunDay`, `#clearSkySolarMj`, `#applyClimateRegime`,
  `#REGIME_SOLAR_WIND`.
- `doc-derived`: `lat.md/weather.md` ("Daily weather", "Forecasts"),
  `lat.md/events-markets.md` ("Events").
