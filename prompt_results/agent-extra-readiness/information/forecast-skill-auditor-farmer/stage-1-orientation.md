# Stage 1: Orientation

Do `buildObservation` and the reads surface forecast intervals, forecast tools and the submission schema?

- Stage gate: Exposed + Reachable
- Verdict: Functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Weather forecast with intervals is produced on read | Pass | `observe-views.ts:2374`, `observe.ts:551`, `field-work-advisory.ts:198` call `forecastWeatherWithConfidence` |
| Submission tool registered | Pass | `tools/registry/info-economy.ts:1146` `submit_forecast` |
| Calibration read tool registered | Pass | `tools/registry/info-economy.ts:1317` `get_forecast_calibration` |
| Portfolio read includes calibration | Pass | `tools/registry/info-value.ts:137-156` |
| Schema documents accepted variables | Pass | `info-economy.ts:1150-1151` lists tMaxC, tMinC, precipMm, rainProbability, price |

## Trace

- Tool/schema: `submit_forecast`, `get_forecast_calibration`, `get_value_of_information`.
- Registration/availability: order 84 / 84.5 / 85.5; phase `*`.
- Handler: `submit_forecast` invoke at `info-economy.ts:1152`.
- Engine mutation: appends to `infoNetwork.forecastSubmissions` and `state.forecasts`.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: `FORECAST_SUBMISSION_LIMIT = 500` (`marketing-plan.ts:41`).
- Observation/alert: calibration block in the tool result.
- Ledger/NAV: none (submitting is free).
- Source symbol: `src/farmbench/tools/registry/info-economy.ts:1146`
- Evidence class: source-verified

## What works

The agent can see intervals, submit forecasts and read back calibration through the public surface.

## What is broken or missing for an AI agent

Nothing at orientation.
