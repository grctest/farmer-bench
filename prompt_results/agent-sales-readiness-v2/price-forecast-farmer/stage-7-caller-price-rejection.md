# Stage 7 — Caller-price rejection

WORKS: settlement price is engine-derived; caller forecast value cannot become a price..

## What works

- `spotQuoteForLot` builds the quote from market state/grade/reputation (`markets.ts:721-791`); `IGNORED_SALE_PRICE_ARGS` lists caller price aliases (`:113-130`); `sellSpotLot` validates against the engine quote.
- `createForecastSubmission` validates but does not set any sale price.

## What is broken or missing for an AI agent

- Raw `input-schema-fallbacks.json` still lists `priceCents` for `sell_spot`; generated TS filter removes it (`.ts:881-899`), so raw-artifact consumers see a rejected arg.

## How to fix

- Regenerate raw JSON from `fallbackArgKeysFor` and pin parity.

## Evidence

- Source-verified: `markets.ts:113-130,721-791`; `input-schema-fallbacks.ts:881-899`; raw JSON key inspection.

Lens: Documented price forecasts with intervals and forecast-driven selling versus weather-only forecast variables.

Persona: Seed-1 agent submitting price forecasts with intervals, reading calibration and selling early or late on the forecast.
