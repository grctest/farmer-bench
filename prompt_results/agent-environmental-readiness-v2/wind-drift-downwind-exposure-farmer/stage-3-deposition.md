# Stage 3 — Deposition

**Verdict: Functional, seam mismatch.**

## Design intent

`lat.md/compliance-trade.md` expects a continuous deposition factor deciding target vs off-target product.

## Traced caller chain

`driftDepositionFactor` (`weather.ts:1340`) consumed at `crop-interventions.ts:265-321`.

## What works (evidence)

- [source-verified] Deposition is continuous and drives settlement.

## What is broken or missing for an AI agent (evidence)

- [source-verified] `crop-interventions.ts:272` calls `fieldLocationFromId(field.id)`, ignoring the settable `microclimate.locationM` centroid that hail uses (`agronomy.ts:1208-1210`, `quotes.ts:926-1016`).

## How to fix

- Use `fieldWeatherProfileForField(field).locationM` as the deposition source.
