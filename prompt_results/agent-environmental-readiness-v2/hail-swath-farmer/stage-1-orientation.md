# Stage 1 — Orientation

**Verdict: Exposed/reachable, but no hail-outlook tool.**

## Design intent

`lat.md/weather.md#Field weather`/`lat.md/spatial-realism.md` expect wind direction and field locations legible before an event.

## Traced caller chain

`get_field_status`/`get_climate`/forecast → observation field blocks with `locationM`/`microclimate` and weather wind.

## What works (evidence)

- [source-verified] Observation carries field `locationM`, `microclimate` and weather `windMs/windDirectionDeg`.

## What is broken or missing for an AI agent (evidence)

- [source-verified] `hailSwathIntensity` is engine-only (`weather.ts:1273`); no `get_hail_outlook`; `get_climate` absent from fallback JSON.

## How to fix

- Add `get_hail_outlook` returning per-field swath intensity/predicted damage with `enablingTool: set_field_microclimate`; add `get_climate` to fallback JSON.
