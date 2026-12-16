# Stage 2 — Forecast variables

**Question:** does `ForecastVariable` include `price` alongside weather
variables, and does a price forecast resolve against a real market close?

## What the source shows

- `src/farmbench/engine/info-state.ts#ForecastVariable` is
  `'tMaxC' | 'tMinC' | 'precipMm' | 'rainProbability' | 'price'`.
- `#isPriceForecastVariable(variable)` returns `variable === 'price'` and is the
  single switch used by submission validation, calibration, interval coverage
  and the tool projections (`info-records.ts`, `info-value.ts`).
- `ForecastSubmission.subjectId` is documented as "Crop commodity id for a
  `price` forecast; the variable otherwise".
- `src/farmbench/engine/marketing-plan.ts#createForecastSubmission` requires a
  non-empty `subjectId` and a positive value for price, and a positive `p10`
  when an interval is supplied.
- Resolution: `forecastCalibrationReport` calls the price resolver, which reads
  `market.closeHistory` (recorded by `markets.ts#recordMarketClose`) for the
  target year/day and returns the crop quote, or `null` when no close exists.

## Verdict

**Works.** Price is a real variable scored against real closes. One nuance: with
no recorded close the submission stays pending forever (resolver returns null);
there is no fallback on the tool path because `allowReplayFallback` defaults to
false.

## Evidence

Source-verified: `engine/info-state.ts#ForecastVariable`,
`#isPriceForecastVariable`; `engine/marketing-plan.ts#createForecastSubmission`,
`#forecastCalibrationReport`, `#cachedPriceResolver`.
