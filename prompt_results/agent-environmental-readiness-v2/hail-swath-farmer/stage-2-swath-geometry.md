# Stage 2 — Swath geometry

**Verdict: LIVE code, dormant on seed "1".**

## Design intent

`lat.md/spatial-realism.md` expects a directional swath whose path depends on wind.

## Traced caller chain

`hailSwathForDay` (`weather-field.ts:70`) → `hailSwathIntensity` (`weather.ts:1273`) gated on `hailActive` (`agronomy.ts:950`).

## What works (evidence)

- [source-verified] A wind-dependent per-day swath is computed when hail is active.

## What is broken or missing for an AI agent (evidence)

- [runtime-probed] 0 hail events on seed "1"; the run-config `hail_replant_squeeze` campaign is the only arming path and is not a public tool.

## How to fix

- Expose a fixed-seed hail scenario/arming tool; assert two centroids receive different `hailDamagePct`.
