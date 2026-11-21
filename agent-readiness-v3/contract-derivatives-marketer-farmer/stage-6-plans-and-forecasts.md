# Stage 6 — Plans and forecasts

**Question:** can the agent record marketing plans and submit price forecasts that are later scored for accuracy?

## Intended behavior (design docs)

`lat.md/marketing-channels.md#Marketing plans`: `createMarketingPlanRecord` stores a plan, `evaluateMarketingPlan` scores it, `createForecastSubmission` captures price forecasts for later error analysis. The persona's stage-6 brief explicitly asks for "price-forecast submissions scored for accuracy."

## What works now (seed 1, probe e)

| Mechanic | Current source | Probe verdict |
|---|---|---|
| Record marketing plan | `record_marketing_plan` `src/farmbench/tools/registry/info-economy.ts:922` → `createMarketingPlanRecord` `src/farmbench/engine/marketing-plan.ts:67` | OK; forward strategy + corn allocation + `targetPriceCentsPerUnit:500` stored at revision 1 |
| Grade plan | `evaluateMarketingPlan` `marketing-plan.ts:126` | OK; returned `coherenceScore:35`, `grade:'stale'` (no planted crop on day 1) with per-crop acreage match — real derivation from `state.fields`, not a stub |
| Read plan | `get_marketing_plan` `info-economy.ts:983` | OK; returns plan + evaluation |
| Submit (weather) forecast | `submit_forecast` `info-economy.ts:1008` → `createForecastSubmission` `marketing-plan.ts:201` | OK; `tMaxC` day 5 accepted, stored in `info.forecastSubmissions` and the public `state.forecasts` seam |
| Score forecast accuracy | `forecastCalibrationReport` `marketing-plan.ts:282` via `get_forecast_calibration` `info-economy.ts:1113` | OK for weather; MAE/RMSE/bias/Brier computed against `dailyWeather(seed, day)`. Probe: submission pending until its target day, then verified |

## What is broken or missing now

- **CDM-13 (Medium, NEW): there is no price-forecast submission or scoring path.** `ForecastVariable` is the closed union `'tMaxC' | 'tMinC' | 'precipMm' | 'rainProbability'` (`src/farmbench/engine/info-state.ts:128-132`). `submit_forecast` rejects `variable:'price'` and a `subjectId:'corn_price'` with `VALIDATION_ERROR: "variable must be tMaxC, tMinC, precipMm or rainProbability"` (probe e). Although the public `ForecastRecordState` seam accepts `topic: 'price' | 'yield' | 'weather' | 'cash'` (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts:306`), the only writer `toForecastRecordState` hardcodes `topic:'weather'` (`src/farmbench/tools/registry/info-records.ts:137-160`), and no code ever populates `realizedValue`/`error` on `state.forecasts` (grep: no producer). `lat.md/marketing-channels.md#Marketing plans` claims forecasts are "captured for later error analysis," but the only scored channel is weather. A price-locking agent therefore cannot record and be graded on price calls — a core part of this persona's advertised loop.
- **CDM-17 (Medium, NEW): `record_marketing_plan`'s provider schema omits the load-bearing crop array.** The exported `inputSchema` for `record_marketing_plan` has `additionalProperties:false` and includes `strategy` but no `crops` or `targets` key (probe `schemas`). The handler reads `input['crops'] ?? input['targets']` (`info-economy.ts:168-174`) and throws if absent. Direct dispatcher calls work (dispatch validation uses the broad per-domain schema, `src/farmbench/runner/tool-validation.ts:43-46`), but a native tool-caller following the published schema cannot supply the allocations, so plan creation fails for strict schema-driven providers.
- **Low (advisory): inline calibration seed.** `submit_forecast` passes the hardcoded seed `'farmbench'` to `forecastCalibrationReport` (`info-economy.ts:1100-1104`) while `get_forecast_calibration` uses the run seed (`:1120-1128`). At submission time no forecast is verified yet, so the result is empty; once a target day passes, only the correct-seed tool matters. Low impact, but inconsistent.

## Exact fixes

1. Add a `price` forecast variable to `ForecastVariable` (`info-state.ts:128`), accept a `subjectId` crop, and resolve the "actual" from `marketPrice(state.market, crop)` on the target day in `forecastCalibrationReport` (`marketing-plan.ts:282-323`) rather than from `dailyWeather`. Have `toForecastRecordState` (`info-records.ts:137`) set `topic:'price'` for these submissions, and add a Night resolver that writes `realizedValue`/`error` into `state.forecasts`. This makes the advertised "price forecasts scored for accuracy" real (CDM-13).
2. Add `crops` (and the `targets` alias) to the `record_marketing_plan` fallback key set in `src/farmbench/tools/input-schema-fallbacks.ts` (or give the tool a hand-written schema), so native tool callers can supply the allocations (CDM-17).
3. Pass `context.seed` to the inline `forecastCalibrationReport` call (`info-economy.ts:1103`) for consistency, and keep the plan coherence scoring (`marketing-plan.ts:126-198`) intact.
