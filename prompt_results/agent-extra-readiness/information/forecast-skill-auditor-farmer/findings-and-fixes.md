# Findings and fixes — forecast-skill-auditor farmer

All findings **[source-verified]** with file/symbol and live-caller chain. No runtime probe (`bun` unavailable; no provider authorization).

## F1 — HIGH: `submit_forecast` generated schema cannot express a forecast

`src/farmbench/tools/registry/info-economy.ts#submit_forecast` (line 1021, phase `'*'`) reads `variable`, `subjectId`/`subject_id`/`subject`, `cropId`, `targetYearIndex`/`target_year`, `horizonDays`, `targetDay`/`target_day`/`day`, `value`/`forecastValue`, `p10`, `p90` (lines 1029-1095). That file declares **no** `inputSchema` for any tool, so `src/farmbench/tools/registry.ts#fallbackInputSchema:256-268` generates a closed `additionalProperties: false` schema from `fallbackArgKeysFor('submit_forecast')`. The key tables in `src/farmbench/tools/input-schema-fallbacks.ts` (`COMMON_TOOL_ARG_KEYS:678`, `TOOL_ARG_KEYS_BY_NAME:226`, `ALL_TOOL_ARG_KEYS:655`) contain `horizonDays` (line 800), `p10`/`p90` (831-833) but not `variable`, `value`, `subjectId`, `subject`, `targetDay` or `forecastValue`. Live chain: native tool schema → `validateToolArgs` (`src/farmbench/runner/tool-validation.ts`) → `VALIDATION_ERROR` before `invoke`. An agent therefore cannot submit a price (or any) forecast through the public surface, so no submission is ever scored.

**Fix:** add `submit_forecast: ['variable','subjectId','subject_id','subject','cropId','targetYearIndex','target_year','horizonDays','targetDay','target_day','day','value','forecastValue','p10','p90']` to `TOOL_ARG_KEYS_BY_NAME` in `input-schema-fallbacks.ts`, or give `submit_forecast` a hand-written `inputSchema` in `info-economy.ts`.

## F2 — MEDIUM: price intervals submitted with `p10`/`p90` are never scored

`submit_forecast` accepts `p10`/`p90` for any variable (`info-economy.ts:1093-1132`), but both read paths filter price out before coverage scoring and publish `intervalCoverageScope: 'weather'` (`info-economy.ts:1151-1173,1200-1213`). `src/farmbench/engine/weather.ts#forecastIntervalCoverage:1469-1478` also lacks a price resolver, mapping any non-weather variable to a rain-probability proxy. `src/farmbench/tools/registry/info-value.ts#get_value_of_information:114-118` passes *all* submissions without filtering, so that path can publish a meaningless price coverage value.

**Fix:** parameterize `forecastIntervalCoverage` with the same `resolveRealized` used by `forecastCalibrationReport` (`marketing-plan.ts:398-421`), score price intervals against replayed closes, and apply one consistent filter/scope in both info-economy and info-value.

## F3 — MEDIUM: `ForecastInterval` carries no variable identity

`src/farmbench/engine/weather.ts#ForecastInterval:132-136` is only `{p10,p50,p90}`. Identity is encoded structurally in `WeatherForecast.confidence` keys (139-152) or in `ForecastSubmission.variable` (`src/farmbench/engine/info-state.ts:141`), not in the interval type. A bare interval cannot be attributed to a variable.

**Fix:** add an optional `variable` discriminant to `ForecastInterval` and set it at each `forecastInterval(...)` call site in `forecastWeatherWithConfidence`.

## F4 — LOW: published weather variables exceed the submittable union

`WeatherForecast.confidence` publishes `et0Mm`, `solarMj` and `windMs` bands (`weather.ts:147-150`), but `ForecastVariable` (`info-state.ts:128-133`) and `submit_forecast`'s `parseForecastVariable` (`info-economy.ts:1036-1048`) accept only `tMaxC`, `tMinC`, `precipMm`, `rainProbability`, `price`. Those three bands can be seen but never submitted or scored.

**Fix:** extend the union and add realized-value branches in `forecastCalibrationReport` and `forecastIntervalCoverage`.

## Suspected seam checked and rejected (source-verified)

The prompt's suspicion that `ForecastVariable` is weather-only and blocks price forecasts is **false**: `info-state.ts:128-133` includes `price`, `marketing-plan.ts#createForecastSubmission:328-338` validates a price subject, `info-economy.ts#submit_forecast:1051` enforces a crop price subject, and `marketing-plan.ts#forecastCalibrationReport:413-421` scores price against a resolver. The actual blocker is F1 (schema), not the variable union.

## Passing checks (source-verified)

- `forecastWeatherWithConfidence` live callers: `observe-views.ts:1966`, `observe-alerts.ts:1161,1190,1800`, `info-advice.ts:127`, `observe.ts:518`, `registry-work-order-harvest.ts:78`.
- Bands narrow with horizon via `forecastErrorScale` (`weather.ts:1395-1397`) and are coherent under physical floors (`weather.ts:1407-1411`).
- `forecastCalibrationReport` scores all five `ForecastVariable` values including price (`marketing-plan.ts:398-450`).
- Harvest work-order frost gate consumes forecast point values (`registry-work-order-harvest.ts:69-89`).
