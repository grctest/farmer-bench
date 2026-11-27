# Stage 4 — Variable scope

## Question

Does `ForecastVariable` cover every variable the docs promise, including price?

## Intended contract (docs)

`lat.md/marketing-channels.md#Marketing plans` (lines 27–29) is explicit: "Marketing plans and forecast submissions record intent and measure forecast accuracy", and "`createForecastSubmission` captures **price forecasts** for later error analysis." `lat.md/weather.md#Forecasts` covers weather intervals; `lat.md/runner-scripts.md#Lifecycle drivers` (line 17) notes `oracle_partial` has "no forecast-access hook" yet, but does not retract the marketing promise.

## What works

- `src/farmbench/engine/info-state.ts#ForecastVariable:128-132` is a closed, validated union with aliases at the tool boundary; `src/farmbench/engine/marketing-plan.ts#createForecastSubmission:201-254` range-checks temperature, precipitation, and rain probability and rejects dates in the past.
- The four supported weather variables are genuinely submittable and scored: the `--seed 1` probe submitted `tMaxC` successfully (`FC-0-1-2`), and `get_forecast_calibration` reported it in `errors` with `variable:'tMaxC'`.
- Price *plans* (not forecasts) are supported: `record_marketing_plan` accepts `targetPriceCentsPerUnit` per crop through `src/farmbench/engine/info-state.ts#MarketingPlanCrop:107-116`, so an agent can record a price expectation in the plan record — but that field is never scored as a forecast.

## What is broken or missing for an AI agent

- **`ForecastVariable` is weather-only.** `info-state.ts:128-132` lists only `tMaxC | tMinC | precipMm | rainProbability`. There is no price variable, no crop identity on `ForecastSubmission` (`info-state.ts:135-142`), and no price actual in `forecastCalibrationReport` (`marketing-plan.ts:282-368` scores exclusively against `dailyWeather(seed, targetDay)` at line 294).
- **The tool rejects price spellings.** `src/farmbench/tools/registry/info-economy.ts#parseForecastVariable:222-238` accepts only the four weather ids and their aliases. `--seed 1` probe: `variable:'price' → VALIDATION_ERROR`, `'priceCents' → VALIDATION_ERROR`, `'cornPriceCentsPerBu' → VALIDATION_ERROR`, while `tMaxC → OK`. The declared schema even offers `priceCents`/`priceCentsPerBu` keys generically, so a schema-only agent will construct a call that the handler rejects.
- **No price-forecast producer or consumer exists.** `grep` for `priceForecast|forecastPrice|price forecast` across `src/farmbench` returns nothing; `runner/lifecycle-drivers.ts:116-120` documents `oracle_partial` as a non-scoring control that "currently reuses the survivalist script" with no forecast-access hook. The promised price-forecast calibration loop has neither an actual series nor a scorer. This is finding [F1](findings-and-fixes.md#f1-critical).

## Fix

1. Extend `ForecastVariable` with a price variable (e.g. `'priceCentsPerBu'`) and add `cropId` to `ForecastSubmission` so a price forecast is unambiguous.
2. Extend `parseForecastVariable` with price aliases and update `createForecastSubmission` validation to price-appropriate ranges.
3. In `forecastCalibrationReport`, resolve the actual price from the seeded market path used by `src/farmbench/engine/markets.ts#stepMarketPrices` for the submission's crop and target day, and add price rows to `ForecastErrorRecord` and the aggregate MAE/RMSE/bias. Alternatively, remove the price promise from `lat.md/marketing-channels.md#Marketing plans` if price forecasting is deliberately out of scope.

## Evidence citations

`src/farmbench/engine/info-state.ts#ForecastVariable:128`, `#ForecastSubmission:135`, `#MarketingPlanCrop:107`; `src/farmbench/engine/marketing-plan.ts#createForecastSubmission:201`, `#forecastCalibrationReport:282`, line 294; `src/farmbench/tools/registry/info-economy.ts#parseForecastVariable:222`; `src/farmbench/runner/lifecycle-drivers.ts:116-120`; `--seed 1` probe field `VARIABLE_SCOPE`.
