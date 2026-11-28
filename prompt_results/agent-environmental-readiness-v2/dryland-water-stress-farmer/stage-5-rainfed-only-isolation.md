# Stage 5 — Rainfed-only isolation

**Verdict: Isolation assumed, not proven.**

## Design intent

`lat.md/land-water.md` expects a rainfed drought effect to stand alone without a water rescue.

## Traced caller chain

`etWaterQualityFactor({ irrigated })` (`agronomy.ts:143-165`).

## What works (evidence)

- [source-verified] The persona never calls `irrigate_field`, so no irrigation event is created.

## What is broken or missing for an AI agent (evidence)

- [source-verified] `irrigated?: boolean` is declared but never referenced in `etWaterQualityFactor`; caller passes it from `state.water.irrigationEvents` (`:1438-1442`).

## How to fix

- Consume the flag or delete it; add a rainfed-vs-irrigated counterfactual so isolation is proven.
