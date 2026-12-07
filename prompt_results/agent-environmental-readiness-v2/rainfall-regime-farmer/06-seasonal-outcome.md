# Stage 6 — Seasonal outcome

Yield and marketing settlement should reflect the realized water regime, not just the forecast.

## What works

- Yield responds to realized ET deficits and waterlogging through the agronomy tick (`src/farmbench/engine/agronomy.ts`), not to the forecast.
- Soil water is advanced from realized precipitation and et0 each quarter-day (`src/farmbench/engine/soil.ts:518-566`), so a wet or dry regime propagates into growth.
- Marketing settlement reads realized harvested lots through the engine quote chain ([[crops#Engine-authoritative settlement]]).

## What is broken or missing for an AI agent

- There is no end-of-season reconciliation that compares realized precipitation to the anchor and attributes yield to the regime. The gap is visible daily but never closed into an outcome statement, so the agent cannot learn whether its regime read was right.
- The forecast uncertainty is not scored back to the agent: `forecastIntervalCoverage` exists (`src/farmbench/engine/weather.ts`, [[weather#Forecasts]]) but is not surfaced in the climate read, so forecast skill is invisible.

## What is live

The realized path, not the forecast, is what settles yield and sales; the forecast is correctly advisory.
