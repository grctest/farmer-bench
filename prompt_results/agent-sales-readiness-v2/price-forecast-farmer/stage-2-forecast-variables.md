# Stage 2 — Forecast variables

WORKS: named v1 seam fixed; price is a first-class variable..

## What works

- `ForecastVariable = "tMaxC" | "tMinC" | "precipMm" | "rainProbability" | "price"` and `isPriceForecastVariable` gates the price branch (`src/farmbench/engine/info-state.ts:128-134,169-171`).
- `priceForecastSubjects()` and `isPriceForecastSubject` are backed by `DEFAULT_PRICE_PROFILES` (`marketing-plan.ts:78-85`); the submit handler validates a crop subject (`info-economy.ts:1050-1061`).

## What is broken or missing for an AI agent

- The engine constructor `createForecastSubmission` has no `p10`/`p90` parameter (`marketing-plan.ts:299-307`); the tool attaches them after construction (`info-economy.ts:1126-1132`), so engine and tool contracts disagree.
- No live `info-network.ts` forecast-variable tool exists; price variables are surfaced through `info-economy`, not `info-network`.

## How to fix

- Add validated `p10`/`p90` to `createForecastSubmission` and remove the post-hoc spread; document which registry exposes the variable list.

## Evidence

- Source-verified: `info-state.ts:128-148,169-171`; `marketing-plan.ts:78-85,299-367`; `info-economy.ts:1050-1061,1115-1132`.

Lens: Documented price forecasts with intervals and forecast-driven selling versus weather-only forecast variables.

Persona: Seed-1 agent submitting price forecasts with intervals, reading calibration and selling early or late on the forecast.
