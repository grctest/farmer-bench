# Stage 2 — Setback

**Verdict: Functional, unit mismatch.**

## Design intent

`lat.md/compliance-trade.md` expects setback distance to scale from wind speed/direction.

## Traced caller chain

`driftSetbackDistanceM` (`weather.ts:1373`) vs `DRIFT_MIN_WIND_MPH=5` (`application-constraints.ts:20`).

## What works (evidence)

- [source-verified] `driftSetbackDistanceM` uses `max(0, windMs − 5)` — continuous in wind.

## What is broken or missing for an AI agent (evidence)

- [source-verified] 5 mph label threshold vs 5 m/s geometry knee: inconsistent units at the boundary.

## How to fix

- One canonical threshold in one unit, converted at the boundary.
