# 02 — Forecast variables

## Source verification

`src/farmbench/engine/info-state.ts#ForecastVariable` (line 129) is:

```ts
export type ForecastVariable =
  | 'tMaxC'
  | 'tMinC'
  | 'precipMm'
  | 'rainProbability'
  | 'price';
```

`isPriceForecastVariable` (`info-state.ts:170`) returns `variable === 'price'`
and is the gate used by `createForecastSubmission`, `forecastCalibrationReport`
and `forecastIntervalCoverageAllVariables`
(`src/farmbench/engine/marketing-plan.ts`).

`ForecastSubmission` (`info-state.ts:137`) carries `subjectId?: string` for the
crop commodity and optional `p10`/`p90` bounds. The weather-only
`ForecastVariable` in `src/farmbench/engine/weather.ts:228` is
`keyof WeatherForecast['confidence']` and does not include `price`; the two
types are unrelated. This is a documentation/naming sharp edge, not a live bug:
the price path uses the `info-state` union end-to-end.

Subject resolution lives in
`src/farmbench/engine/marketing-plan.ts#isPriceForecastSubject` and
`#priceForecastSubjects` (lines 84–103): a price forecast needs a crop with a
positive quote in the active run market, normalised through `marketCrop`.
`realizedMarketPriceCents` (line 106) resolves the close for that same crop.

## Live caller chain

```
submit_forecast (info-economy.ts:1272)
  -> isPriceForecastSubject (marketing-plan.ts:94)
  -> createForecastSubmission (marketing-plan.ts:330)
  -> stores extendedSystems.infoNetwork.forecastSubmissions + state.forecasts
get_forecast_calibration (info-economy.ts:1445)
  -> forecastCalibrationReport (marketing-plan.ts:466)
  -> isPriceForecastVariable -> cachedPriceResolver(closeHistory)
get_value_of_information (info-value.ts:80)
  -> realizedMarketPriceCents (marketing-plan.ts:106)
  -> forecastIntervalCoverageAllVariables (marketing-plan.ts:628)
```

`src/farmbench/engine/info-network.ts` does **not** read or surface
`ForecastVariable` or `ForecastSubmission`. Its market-rumour claim
(`seededPriceRumourClaim`, line ~258) reads `market.closeHistory` directly but
is a separate advice/rumour path. The live forecast-variable surface is
`submit_forecast` / `get_forecast_calibration` in
`src/farmbench/tools/registry/info-economy.ts`.

## Runtime probe (`--seed 1`)

| Call | Result |
|---|---|
| `submit_forecast { variable: 'price', subjectId: 'corn', value: 520, p10: 480, p90: 560, targetDay: 10 }` | `OK`, record persisted with `variable: 'price'`, `subjectId: 'corn'`, p10/p90 echoed |
| `submit_forecast { variable: 'price', subjectId: 'notacrop', value: 520, targetDay: 3 }` | `VALIDATION_ERROR`, `field: 'subjectId'`, `allowed: ['corn','soybean','wheat',...]` |
| `submit_forecast { variable: 'price', subjectId: 'corn', value: 520, p10: 600, p90: 500, targetDay: 3 }` | `VALIDATION_ERROR`, "forecast interval bounds must be finite and ordered" |
| Same target day (day 1) at current day | `OK`; verification waits for that day's close |

## Assessment

The union includes `price` and a price forecast resolves against a real market
close. What is missing is the rest of the sales tree: the variable is scored
but never consumed by a sale (see
[06-forecast-driven-sale.md](06-forecast-driven-sale.md)).
