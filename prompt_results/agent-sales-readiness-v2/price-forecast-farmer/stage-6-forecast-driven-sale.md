# Stage 6 — Forecast-driven sale

CONFIRMED GAP: no sale handler reads a forecast submission..

## What works

- Advice signals can move a spot sale (`markets-tool-sell-spot.ts:129-155,558-575`) — but via `signalRef`, not a forecast.
- Marketing plans are stored and scored for coherence/acres/shares (`marketing-plan.ts:createMarketingPlanRecord/evaluateMarketingPlan`), with target price validated but not used in settlement.

## What is broken or missing for an AI agent

- Recursive search finds `forecastSubmissions` readers only in `info-state.ts`, `info-economy.ts` (count/submit/calibration) and `info-value.ts`. No handler in `tools/registry/markets.ts` reads a submission; `sell_spot` accepts `signalRef`, never a forecast id.
- `targetPriceCentsPerUnit` is validated/stored but not consumed by `evaluateMarketingPlan` or any sale path.

## How to fix

- Add `sell_on_forecast` that reads a submission and band, compares with `spotQuoteForLot`, defers or sells, and writes the forecast id into the ledger memo.

## Evidence

- Source-verified: recursive symbol search across `src/`; `markets-tool-sell-spot.ts:129-155,558-575`; `marketing-plan.ts:299-367`.

Lens: Documented price forecasts with intervals and forecast-driven selling versus weather-only forecast variables.

Persona: Seed-1 agent submitting price forecasts with intervals, reading calibration and selling early or late on the forecast.
