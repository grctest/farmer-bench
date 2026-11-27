# Stage 3 — Submission

WORKS: handler accepts and persists an interval with validation..

## What works

- `submit_forecast` checks finite/bounded `p10 <= p90`, calls `createForecastSubmission`, attaches bounds, caps history at `FORECAST_SUBMISSION_LIMIT` (500) and persists to `info.forecastSubmissions` and `state.forecasts` (`info-economy.ts:1093-1156`).
- Generated schemas express the interval keys (stage 1 evidence).

## What is broken or missing for an AI agent

- `ForecastSubmission.p10/p90` are documented as "scored by forecastIntervalCoverage" (`info-state.ts:145-147`) but that scorer has no price branch (stage 4).
- `realizedMarketPriceCents` and calibration replay use no-arg `createMarketState()` (`marketing-plan.ts:67`), so catalog-overridden bases are not honoured in verification.

## How to fix

- Give the interval scorer a resolver; thread catalog profiles into the close replay.

## Evidence

- Source-verified: `info-economy.ts:1093-1156`; `info-state.ts:145-147`; `marketing-plan.ts:52-75`.
- Runtime-probed: `createForecastSubmission` with value 480, subject corn, target day 20 returned the record without bounds (engine constructor), confirming the contract split.

Lens: Documented price forecasts with intervals and forecast-driven selling versus weather-only forecast variables.

Persona: Seed-1 agent submitting price forecasts with intervals, reading calibration and selling early or late on the forecast.
