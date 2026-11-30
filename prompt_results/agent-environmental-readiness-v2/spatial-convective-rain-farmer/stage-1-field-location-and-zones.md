# Stage 1 — Field location and zones

The agent must see where each field sits before reasoning about correlated exposure.

## What works
`fieldLocationFromId` hashes a field id into a stable ±5,000 m centroid (`src/farmbench/engine/weather.ts:1267`, `lat.md/weather.md#Field weather`), and observation publishes `locationM` on the field view (`observe-views.ts:1964-1978` per the design docs). `lat.md/spatial-realism#Field zones` documents the zone/grid truth behind standard runs.

## What is broken or missing for an agent
No tool exposes the daily convective-cell centroid or the computed distance/correlation for a field, so the agent cannot compare a diversified footprint against the storm track.

## Fix
Add the cell geometry fields described in `findings-and-fixes.md#F3` to the field observation.

## Evidence
[S] source-verified; field-id lookup confirmed in `weather.ts:1267`. No provider invoked.

## Renewal (current source)

Stage is functional for location: `fieldLocationFromId` (`weather.ts`) still hashes stable centroids and `locationM` is published. The residual is observability of the convective cell geometry (F2), not the location mapping itself.
