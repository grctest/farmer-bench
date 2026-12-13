# Stage 2 - Forecast variables

Does `ForecastVariable` actually include a price variable, or only weather
variables?

**Verdict: Functional - the named suspect seam is stale.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Forecast union | `'tMaxC' | 'tMinC' | 'precipMm' | 'rainProbability' | 'price'` | `src/farmbench/engine/info-state.ts:128-133` |
| Price predicate | `isPriceForecastVariable` | `src/farmbench/engine/info-state.ts:169-171` |
| Submission record | optional `subjectId`, `p10`, `p90` | `src/farmbench/engine/info-state.ts:135-148` |
| Parser aliases | `market_price`, `crop_price`, `price_cents`, `priceCentsPerBu` | `src/farmbench/tools/registry/info-economy.ts:240-262` |

## Trace

The union includes `price`, and a price submission must name a crop subject
with a positive market quote (`isPriceForecastSubject`,
`src/farmbench/engine/marketing-plan.ts:85-100`; tool check
`src/farmbench/tools/registry/info-economy.ts:1192-1203`). `subjectId` names
the crop commodity; `toForecastRecordState` preserves its unit
(`src/farmbench/tools/registry/info-records.ts:142-180`).

Note: a second, unrelated `ForecastVariable` type exists in
`src/farmbench/engine/weather.ts:143` (`keyof WeatherForecast['confidence']`).
It is a local weather type, not the marketing forecast union; import sites
must use the `info-state` one (as `info-economy.ts` does).

## What works

- Price is a first-class forecast variable with a subject and an interval.
- Weather variables remain available.

## What is missing

- Nothing for this stage.

## Fix

None; consider renaming the weather-local type to `WeatherForecastVariable` to
remove the name collision.

## Evidence class

source-verified.
