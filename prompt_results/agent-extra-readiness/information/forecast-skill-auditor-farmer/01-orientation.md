# Stage 1 — Orientation

**Question:** do `buildObservation` and the reads surface forecast intervals, forecast tools and the submission schema?

## What works

- `lat.md/weather.md#Forecasts` promises intervals an agent can plan with. The live chain is `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` → `src/farmbench/engine/observe-views.ts` / `observe-alerts.ts` / `src/farmbench/engine/observe.ts#buildObservation` → `get_observation`; harvest work orders consume the point value (`src/farmbench/tools/registry-work-order-harvest.ts`). **[source-verified]**
- `submit_forecast` and `get_forecast_calibration` are registered with phase `'*'` in `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`, so they are exposed in every phase. **[source-verified]**
- **Now fixed:** `submit_forecast` is schema-expressible — `src/farmbench/tools/input-schema-fallbacks.json#tools.submit_forecast` now lists `variable`, `subjectId`, `forecastValue`, `targetDay`, `targetYearIndex`, `value`, `horizonDays`, and `p10`/`p90` come from the shared `all` key set. The prior `VALIDATION_ERROR` blocker is gone. **[source-verified]**

## What is broken / missing

- Nothing at the orientation layer. Schema visibility is inferred from the fallback tables, not from a runtime probe. **[source-verified]**

## How to fix

- None at this stage; keep the fallback table in lockstep with `submit_forecast`'s `asRecord` reads (`info-economy.ts:1029-1132`).
