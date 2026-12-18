# Stage 4 — Variable scope: does `ForecastVariable` cover price, and which type does submission use?

## Documented contract

- `lat.md/marketing-channels.md#Marketing plans`: `createForecastSubmission` captures **price forecasts**; `isPriceForecastSubject` accepts positive quotes in the active run market, including catalog-defined commodities; `forecastCalibrationReport` scores against bounded realized closes; MAE/RMSE/bias per variable.
- `lat.md/information-programs.md#Advice and rumours`: interval coverage across **both weather and price forecasts**.
- `lat.md/tool-catalog.md` groups `submit_forecast`/`get_forecast_calibration` under info/observation tools.

## Source-verified trace

- **Submission union (price-inclusive)** — `src/farmbench/engine/info-state.ts#ForecastVariable` (`:129-134`): `'tMaxC' | 'tMinC' | 'precipMm' | 'rainProbability' | 'price'`. `isPriceForecastVariable` (`:170`) returns true only for `'price'`.
- **Weather union (weather-only)** — `src/farmbench/engine/weather.ts#ForecastVariable` (`:187`): `keyof WeatherForecast['confidence']` = `tMinC | tMaxC | precipMm | et0Mm | solarMj | windMs | relativeHumidityPct` — **no `price`, no `rainProbability`**.
- **Which one the submission path uses**: `tools/registry/info-economy.ts:18-22` imports `type ForecastVariable` from `engine/info-state.ts`; `createForecastSubmission` (`engine/marketing-plan.ts:332`) imports it from `engine/info-state.ts` (`:7,9`); `parseForecastVariable` (`info-economy.ts:240-265`) maps `price`/`market_price`/`crop_price`/`price_cents` etc. to `'price'` and validates `isPriceForecastSubject` (`:1221-1234`) before accepting. So a price forecast is submitted through the correct price-inclusive union.
- **Which one the scorer uses**: `ForecastErrorRecord.variable` and `ForecastCalibrationReport.byVariable` are typed with the `info-state` union (`marketing-plan.ts:7,427,447-449`). `forecastIntervalCoverageAllVariables` splits price vs weather with `isPriceForecastVariable` (`:636-641`). All correct.
- **Public API exposure**: `src/farmbench/public/engine.ts` and `engine-production.ts` export **neither** `ForecastVariable` type (grep: no matches; `api-manifest.json` has no forecast symbol). The prior audit's claim that both reach the public barrel is no longer true.

## What works

- Price is a first-class variable on the live submission and scoring path: the correct union is imported, `price` is parsed from several aliases, and a crop subject with a positive market quote is enforced.

## What is broken / missing for an AI agent

- **Duplicate exported type name with different members** remains internally (`info-state.ts` 5 members vs `weather.ts` 7 members). An internal importer that grabs the weather-only union silently loses `price`/`rainProbability`; conversely the weather union has `et0Mm`/`solarMj`/`windMs`/`relativeHumidityPct` which the submission union lacks (a forecast for those cannot be submitted at all, even though `forecastWeatherWithConfidence` publishes them). Downgraded to LOW because the live public-tool path uses the right type and neither is publicly exported now.

## Fix

Rename the weather type to `WeatherForecastVariable` (or define a single canonical union in a leaf module and re-export it from both `info-state.ts` and `weather.ts`). Decide explicitly whether `et0Mm`/`solarMj`/`windMs`/`relativeHumidityPct` should be submittable; if so, extend the submission union, `parseForecastVariable` and `createForecastSubmission` validation together.
