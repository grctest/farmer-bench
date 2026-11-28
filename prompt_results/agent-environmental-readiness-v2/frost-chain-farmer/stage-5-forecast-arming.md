# Stage 5 — Forecast arming

**Verdict: Functional same-day, not forecast-driven.**

## Design intent

`lat.md/weather.md#Field weather` expects the agent to arm protection ahead of a cold night.

## Traced caller chain

`armFrostProtection` (`water-operations.ts:272-301`) sets `targetDay = clock.day`; `advanceWaterOpsNight` resolves against `dailyWeather(seed, clock.day).tMinC` (`:322-351`).

## What works (evidence)

- [source-verified] Persisted survival cannot be overwritten by a weaker guard.

## What is broken or missing for an AI agent (evidence)

- [source-verified] Arming reads same-day `dailyWeather(seed, clock.day).tMinC` (`:218`) and targets the same day (`:301`); resolution reads same-day weather (`:343`).

## How to fix

- Accept `targetDay` and forecast `forecastMinC`, arm for the next night, resolve against the target night; keep the stronger-guard invariant.
