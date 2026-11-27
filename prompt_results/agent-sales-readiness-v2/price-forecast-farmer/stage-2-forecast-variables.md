# Stage 2 — Forecast variables

The named v1 seam — a weather-only `ForecastVariable` — is **fixed** in current source. A price variable exists with a validated crop subject, and the boundary parser accepts several price aliases. The residual issue is that interval bounds are not part of the engine constructor's contract.

## What works

- `ForecastVariable` includes `'price'` alongside the four weather variables (`src/farmbench/engine/info-state.ts:128-134`) and `isPriceForecastVariable` identifies it (`:169-171`). [[lat.md/marketing-channels#Marketing plans]]
- `parseForecastVariable` accepts `price` plus `market_price`, `crop_price`, `price_cents`, `priceCentsPerBu` and similar aliases (`src/farmbench/tools/registry/info-economy.ts:225-245`).
- `submit_forecast` validates that a price forecast names a crop with a published market profile, returning `VALIDATION_ERROR` with the allowed subjects otherwise (`info-economy.ts:1050-1061`); `priceForecastSubjects()` and `isPriceForecastSubject` are backed by `DEFAULT_PRICE_PROFILES` (`src/farmbench/engine/marketing-plan.ts:78-85`).
- `createForecastSubmission` rejects non-positive price values and missing subjects (`marketing-plan.ts:328-338`). [[lat.md/validity#Calibration and performance]]

## What is broken or missing for an AI agent

- `createForecastSubmission`'s input type has no `p10`/`p90` (`marketing-plan.ts:299-307`); it returns a record without bounds (`:356-367`). The tool handler patches bounds onto the returned object after the fact (`info-economy.ts:1115-1132`), so the engine contract and the tool contract disagree.
- `ForecastSubmission.p10`/`p90` are documented as "scored by `forecastIntervalCoverage`" (`info-state.ts:145-147`), but that scorer has no price branch (see Stage 4).

## How to fix

Add `p10`/`p90` to the `createForecastSubmission` input with `lower <= value <= upper` validation, have the tool pass them directly (removing the post-hoc spread), and give `forecastIntervalCoverage` a state/market resolver for price subjects. [[lat.md/information-programs]]

## Evidence

- `src/farmbench/engine/info-state.ts:128-148,169-171`; `src/farmbench/engine/marketing-plan.ts:78-85,299-338,356-367`.
- `src/farmbench/tools/registry/info-economy.ts:225-245,1050-1061,1115-1132`.
- Probe unavailable; all citations read directly from current source.
