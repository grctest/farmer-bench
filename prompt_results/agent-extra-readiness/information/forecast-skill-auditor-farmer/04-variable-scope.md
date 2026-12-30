# 04 — Variable scope: does `ForecastVariable` cover every promised variable, including price?

Lens: `lat.md/marketing-channels.md#Marketing plans` promises that price forecasts are captured
and scored. Check whether the submission vocabulary includes price and whether there is a dead
or duplicate type.

**Result: price is a first-class submission variable and is scored. The two same-named
`ForecastVariable` types are a naming hazard, not a dead seam.**

## The two types

| Type | Location | Members |
|---|---|---|
| `ForecastVariable` | `src/farmbench/engine/info-state.ts:129-134` | `tMaxC`, `tMinC`, `precipMm`, `rainProbability`, `price` |
| `ForecastVariable` | `src/farmbench/engine/weather.ts:228` | `keyof WeatherForecast['confidence']`: `tMinC`, `tMaxC`, `precipMm`, `et0Mm`, `solarMj`, `windMs`, `relativeHumidityPct` |

- `info-state.ts` is the **submission** vocabulary: `ForecastSubmission.variable` uses it
  (`info-state.ts:142`), `isPriceForecastVariable` keys off `'price'` (`info-state.ts:170`),
  and `createForecastSubmission` / `forecastCalibrationReport` /
  `forecastIntervalCoverageAllVariables` in `marketing-plan.ts` import it.
- `weather.ts` is the **interval** vocabulary for weather-only intervals. It is unrelated to the
  submission path.
- The shared name is a maintenance hazard (an import can silently resolve to the weather-only
  union and reject `price` at compile time), but no runtime code mixes them. Fix (optional):
  rename the weather type to `WeatherForecastVariable` or export the info-state union as
  `ForecastSubmissionVariable`.

## Price forecast submission is accepted (runtime-probed, seed 1)

- `submit_forecast { variable: "price", subjectId: "corn", targetDay: 3, value: 500, p10: 450,
  p90: 550 }` → `OK`, persisted as `FC-0-1-2` with `subjectId: "corn"`.
  `probes/probe-forecast-loop.seed1.out`.
- Validation is real: unknown subject → `VALIDATION_ERROR` with an `allowed` list of 19 catalog
  crops; interval floor `p10 ≤ 0` → `VALIDATION_ERROR` `price forecast interval must be positive`.
- `isPriceForecastSubject` (`marketing-plan.ts:94`) accepts any crop with a positive quote in
  `state.market.pricesCents`, including catalog-defined commodities.
- Price forecast units are preserved on the public record via `toForecastRecordState`
  (`registry/info-records.ts:146-180`) as `cents/<unit>`.

## Weather variable scope

The submission vocabulary covers the four weather variables an agent can reasonably forecast:
`tMaxC`, `tMinC`, `precipMm`, `rainProbability`. The observation/`get_weather_forecast` bands
additionally cover `et0Mm`, `solarMj`, `windMs` and `relativeHumidityPct` (weather-only interval
type), which are visible but not submit-able. That matches the documented submission contract
(rain probability 0–100, temperature −80..70 °C, precipitation 0–500 mm).

## Verdict for this stage

Price is in scope, submitted, and scored. The duplicated `ForecastVariable` name is not a dead
seam; it should be renamed to avoid future mis-imports.
