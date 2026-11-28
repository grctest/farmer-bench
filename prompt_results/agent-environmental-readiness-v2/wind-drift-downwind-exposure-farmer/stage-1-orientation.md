# Stage 1 — Orientation

**Verdict: Exposed/reachable; partial risk read.**

## Design intent

`lat.md/weather.md#Field weather` expects continuous wind speed/direction and neighbour locations legible.

## Traced caller chain

`get_field_status`/`get_climate`/forecast → `buildObservation` → `get_drift_risk` (`community.ts:1629+`).

## What works (evidence)

- [runtime-probed] Seed-1 wind spans up to 11.9 m/s with variable direction.
- [source-verified] `get_drift_risk` exists and defaults wind direction from seeded weather.

## What is broken or missing for an AI agent (evidence)

- [source-verified] `get_drift_risk` result omits setback/deposition; caller wind overrides are not labeled advisory; `get_climate` absent from fallback JSON.

## How to fix

- Publish the computed factors and label overrides; add `get_climate` to fallback JSON.
