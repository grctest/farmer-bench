# Stage 4 — Variable scope

Question: does `ForecastVariable` cover every variable the docs promise, including price?

## What works

- `src/farmbench/engine/info-state.ts#ForecastVariable` is `'tMaxC' | 'tMinC' | 'precipMm' | 'rainProbability' | 'price'`; `isPriceForecastVariable` is the shared predicate used by submission, calibration, coverage and record mapping (source-verified).

## What is broken or missing

- A second, same-named `ForecastVariable` exists in `src/farmbench/engine/weather.ts#ForecastVariable` = `keyof WeatherForecast['confidence']` (weather-only, no price). Both are exported from the engine public barrel (`public/engine.ts` / `public/engine-misc.ts` re-export the marketing-plan and weather symbols), so an importer can silently pick the wrong union. The submission path uses the info-state type (`marketing-plan.ts` imports from `info-state.ts`), so price is not rejected by the type - but the collision is a real hazard for new code (F2).
- No runtime value can be a "price" interval inside `WeatherForecast`, which is correct, but the shared name invites exactly the confusion the prompt suspected.

## Evidence

- Source-verified: `info-state.ts` lines 127–171; `weather.ts` line 187; `marketing-plan.ts` imports lines 1–30.
