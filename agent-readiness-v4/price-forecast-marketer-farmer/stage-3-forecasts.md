# Stage 3 — Forecasts (v4)

## Intended behavior

`prompts/44` §3.3 requires forecast submissions, accuracy scoring, and an accuracy signal that feeds something beyond a score.

## Current state

**Broken/missing — PFM-01 still-open (High).** `ForecastVariable` is still weather-only (`src/farmbench/engine/info-state.ts:128-132`); `parseForecastVariable` (`src/farmbench/tools/registry/info-economy.ts:223-239`) rejects `price`, and a seed-1 probe returned `VALIDATION_ERROR {field:'variable', reason:'variable must be tMaxC, tMinC, precipMm or rainProbability'}`. `toForecastRecordState` still writes `topic:'weather'` (`src/farmbench/tools/registry/info-records.ts:158`), and `forecastCalibrationReport` resolves `actual` only from `dailyWeather` (`src/farmbench/engine/marketing-plan.ts:282-294`). The persona's defining action is impossible.

**Broken/missing — PFM-02 still-open.** Only `submit_forecast`, `get_forecast_calibration` and `get_value_of_information` read the calibration (`info-economy.ts:1131,1162`, `src/farmbench/tools/registry/info-value.ts:109`); no observation view, sale price, alert or NAV consumer exists. **PFM-04 still-open:** the submit-response calibration uses hardcoded seed `'farmbench'` (`info-economy.ts:1131-1141`) while the dedicated read uses `context.seed` (`:1156-1166`).

## Fix

Add a price variable plus `cropId`/`subjectId` and a price-close resolver; publish a `forecastSkill` observation view; pass `context.seed` to the submit-preview calibration. See `findings-and-fixes.md` PFM-01/02/04.

## Verdict

Unchanged from v3: there is no price-forecast tech tree, so forecast accuracy cannot be earned or used.
