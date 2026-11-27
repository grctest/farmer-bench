# Stage 5 — Submission

## Question

Can an agent actually submit and score a forecast from the public tool surface under `--seed 1`?

## Intended contract (docs)

`lat.md/marketing-channels.md#Marketing plans` (lines 27–29) names `createForecastSubmission` as the capture path. `lat.md/tool-domains.md#Schema fallbacks` (lines 31–35) says migrated tools expose generated closed schemas so native callers can send real arguments. `lat.md/tools.md#Dispatcher sessions` (lines 13–17) says `invokeTool` enforces validation, idempotency, and round budgets, with the run seed threaded into the tool context.

## What works

- The dispatcher route is live: `createRun({seed:'1'}) → createSession → invokeTool(session,'submit_forecast',{variable:'tMaxC',targetDay:1,value:60})` returned `ok:true, code:OK, submissionId:'FC-0-1-2'`. `src/farmbench/tools/registry/info-economy.ts#submit_forecast:1008-1109` writes both `infoNetwork.forecastSubmissions` and `state.forecasts` through `toForecastRecordState` (line 1091), capped by `FORECAST_SUBMISSION_LIMIT`.
- The seed *is* available to tools: `src/farmbench/runner/dispatcher.ts#invokeToolCore:1308-1318` passes `seed: session.run.seed` in the handler context.
- `get_forecast_calibration` is reachable (`ok:true`) and returns submissions, verified counts, errors, MAE/RMSE/bias, and Brier score.

## What is broken or missing for an AI agent

- **`submit_forecast` scores with a hardcoded seed.** `info-economy.ts:1100-1104` calls `forecastCalibrationReport(submissions, state.clock, 'farmbench')`, while `get_forecast_calibration:1120-1129` and `get_value_of_information` (`src/farmbench/tools/registry/info-value.ts:76-77,107-111`) use the injected run seed. `--seed 1` probe: the submission's own `calibration.errors[0].actual` was **10.2** with absErr **49.8**; `get_forecast_calibration` and `get_value_of_information` both reported **9.6** / **50.4** for the same submission. A direct contrast at day 1 confirmed seed `'1'` → actual 9.6 vs seed `'farmbench'` → actual 10.2. The agent therefore sees two different skill results for the same forecast depending on which tool it calls. Finding [F2](findings-and-fixes.md#f2-high).
- **The immediate calibration payload mixes two seeds.** Because the same call returns both the stored submission and a `'farmbench'`-seeded report, an agent that trusts `submit_forecast.data.calibration` will grade itself against the wrong weather path; the only correct report is behind a second tool call.
- **Price submission is impossible** (Stage 4 / F1), so the documented "price forecast later error analysis" path cannot be entered at all.
- The declared schema is sufficient for the four weather variables (`variable,value,targetDay,targetYearIndex` present), so this stage's gap is behavioral, not a missing argument.

## Fix

1. Change `submit_forecast`'s invoke signature to `(state, args, context)` and pass `context?.seed ?? 'farmbench'` to `forecastCalibrationReport` at line 1100, matching `get_forecast_calibration`.
2. Add a `--seed 1` regression test asserting `submit_forecast.data.calibration.errors[0].actual === get_forecast_calibration.data.errors[0].actual`.
3. Remove the duplicated `'farmbench'` default from `src/farmbench/tools/registry/info-value.ts:76-77` as well, centralizing seed resolution in one helper so the three callers cannot drift again.

## Evidence citations

`src/farmbench/tools/registry/info-economy.ts#submit_forecast:1008`, line 1100; `#get_forecast_calibration:1113`, line 1125; `src/farmbench/tools/registry/info-value.ts:76-77,107`; `src/farmbench/runner/dispatcher.ts#invokeToolCore:1308-1318`; `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport:282`; `--seed 1` probe fields `SUBMIT_TMAX`, `GET_CALIBRATION`, `GET_VALUE_OF_INFORMATION`, `SEED_CONTRAST`.
