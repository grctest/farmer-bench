# Stage 4 — Variable scope

Does `ForecastVariable` cover every variable the docs promise, including price?

## What works — suspected seam disproven

- `src/farmbench/engine/info-state.ts#ForecastVariable` (line 128) is a five-value union: `'tMaxC' | 'tMinC' | 'precipMm' | 'rainProbability' | 'price'`. Price **is** included. `isPriceForecastVariable` (line 169) returns true for `price`. **[source-verified]**
- Live chain: `createForecastSubmission` (`src/farmbench/engine/marketing-plan.ts:299`) validates a price subject (`328-338`), `submit_forecast` (`src/farmbench/tools/registry/info-economy.ts:1021`) checks `isPriceForecastSubject(priceSubject)` at line 1051 and builds the submission at 1117-1125. **[source-verified]**
- `forecastCalibrationReport` scores price against a resolver (`marketing-plan.ts:413-421`), described as replayed market closes. **[source-verified]**

## What is broken / missing

- The union has no `et0Mm`, `solarMj` or `windMs`, although `WeatherForecast.confidence` publishes bands for them. Those three intervals can be seen but never submitted/scored through `submit_forecast`. **[source-verified]**

## Fix

Extend `ForecastVariable` with the remaining published weather variables and add realized-value branches in `forecastCalibrationReport`; keep `price` as-is.
