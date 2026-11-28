# Stage 1 — Orientation

**Verdict: Exposed/reachable, but no forward heat steering read.**

## Design intent

`lat.md/crops.md#Planting timing and weather losses` expects predicted flowering and heat/dryness outlook legible.

## Traced caller chain

`get_field_status`/`get_climate`/forecast → `buildObservation` → `projectFieldBlocks`/`projectWeatherView`.

## What works (evidence)

- [source-verified] `predictedFloweringDay` is published (`observe-views.ts:2070-2072`); `flowerHotDays` appears after hot days.
- [source-verified] `forecastWeatherWithConfidence` exists as an engine primitive.

## What is broken or missing for an AI agent (evidence)

- [source-verified] No bloom-risk read composes forecast tMax with the crop threshold and projected flowering.
- [source-verified] `get_planting_thermal_advice` is in the fallback JSON with no handler; `get_climate` absent from it.

## How to fix

- Register a planting/heat advice tool returning p10/p50/p90 tMax at projected flowering vs the crop threshold; add `get_climate` to fallback JSON.
