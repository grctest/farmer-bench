# Findings and fixes — forecast-skill-auditor farmer

Re-run against current `src/`. All findings **[source-verified]** with file/symbol and live-caller chain. No `[runtime-probed]` evidence (bun unavailable; no provider authorization).

## F1 — MEDIUM: price intervals are never scored (residual)

`submit_forecast` accepts `p10`/`p90` for any variable (`src/farmbench/tools/registry/info-economy.ts:1093-1132`), but both read paths filter price out before coverage: `submissions.filter(entry => entry.variable !== 'price')` (`info-economy.ts:1151-1152,1200-1201`) with `intervalCoverageScope: 'weather'` (`info-economy.ts:1173,1213`). `src/farmbench/engine/weather.ts#forecastIntervalCoverage:1447` lacks a price resolver, mapping non-weather variables to a rain-probability proxy. `src/farmbench/tools/registry/info-value.ts#get_value_of_information:114` passes all submissions unfiltered, publishing a meaningless price coverage. **[source-verified]**

**Fix:** parameterize `forecastIntervalCoverage` with the same `resolveRealized` used by `forecastCalibrationReport` (`src/farmbench/engine/marketing-plan.ts`), score price intervals against replayed closes, and apply one consistent scope in both info-economy and info-value.

## F2 — MEDIUM: `ForecastInterval` carries no variable identity (residual)

`src/farmbench/engine/weather.ts#ForecastInterval:132-136` is only `{p10,p50,p90}`. Identity lives in `WeatherForecast.confidence` keys (`weather.ts:143-151`) or `ForecastSubmission.variable` (`info-state.ts`), never in the interval type. A bare interval cannot be attributed to a variable. **[source-verified]**

**Fix:** add an optional `variable` discriminant to `ForecastInterval` and set it at every `forecastInterval(...)` call site in `forecastWeatherWithConfidence`.

## F3 — LOW: published weather bands exceed the submittable union (residual)

`WeatherForecast.confidence` publishes `et0Mm`, `solarMj`, `windMs` and `relativeHumidityPct` (`weather.ts:147-150`), but `ForecastVariable` (`src/farmbench/engine/info-state.ts`) and `submit_forecast`'s parser accept only `tMaxC`, `tMinC`, `precipMm`, `rainProbability`, `price`. Those four bands can be seen but never submitted or scored. **[source-verified]**

**Fix:** extend the union and add realized branches in `forecastCalibrationReport` and `forecastIntervalCoverage`, or mark the four bands display-only.

## Now-fixed items

- **Prior F1 HIGH — `submit_forecast` schema could not express a forecast: FIXED.** `input-schema-fallbacks.json#tools.submit_forecast` now includes `variable`, `subjectId`, `forecastValue`, `targetDay`, `targetYearIndex`, `value`, `horizonDays`; `p10`/`p90` are in the shared `all` keys. The generated closed schema admits a full forecast submission. **[source-verified]**
- **Prior suspicion "price is blocked by the variable union": FALSE / never broken.** `info-state.ts#ForecastVariable` includes `price`; `marketing-plan.ts#createForecastSubmission` validates a price subject; `forecastCalibrationReport` scores it. **[source-verified]**

## Passing checks

- `forecastWeatherWithConfidence` live callers confirmed (`observe-views.ts`, `observe-alerts.ts`, `info-advice.ts`, `observe.ts`, `registry-work-order-harvest.ts`). **[source-verified]**
- Bands narrow with horizon via `forecastErrorScale` and stay coherent under physical floors. **[source-verified]**
- `forecastCalibrationReport` scores all five variables including price. **[source-verified]**
