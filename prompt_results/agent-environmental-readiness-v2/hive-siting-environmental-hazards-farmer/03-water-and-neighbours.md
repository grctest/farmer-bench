# Stage 3 — Water and neighbours

Question: does proximity to water points or sensitive neighbours change site risk?

## What works

- **source-verified** `src/farmbench/engine/apiary-quality.ts#assessHiveSiting` now scores
  `water_point` as its own `SITING_WATER_HAZARD` (hazard 0.2 × proximity, herd debit 0.6/day).
  This closes the old "water hazard not represented" gap.
- **source-verified** `src/farmbench/engine/community.ts#nearestSensitiveNeighbour` feeds
  `neighbourDistanceKm` into both the siting quote and the drift roll, so a hive near a
  beekeeper/water body/town sees a larger hazard and a larger drift exposure.
- **source-verified** `src/farmbench/engine/community.ts:914` `WATER_SETBACK_MIN_DISTANCE_M`
  is 30 m and `waterSetbackGate` reports `requiredM`, proximity and a violation flag; the
  community registry uses it for manure/water setbacks, not for hive placement.
- **source-verified** `src/farmbench/engine/apiary-quality.ts#apiaryGeographyFromLandscape`
  treats `waterCheckPassed === true` or `siteKind === 'water_point'` as water distance 0,
  so a water-point site is paradoxically credited as *good* water access while the siting
  assessment debits it as a hazard. Both are defensible (water access vs. livestock traffic),
  but the agent sees them as contradictory numbers.

## What is missing

- There is no separate "water point" entity or inventory; `water_point` is a string in the
  hive seam plus `field.distanceToWaterM`. Proximity is therefore a label, not measured
  geometry, for the siting score (drift geometry does use field locations).

## Fix

- `src/farmbench/engine/apiary-quality.ts#apiaryGeographyFromLandscape`: keep the water-access
  credit but subtract a hazard term when `siteKind === 'water_point'`, or publish both
  `waterAccessKm` and `livestockTrafficHazard` so the readout is not self-contradictory.
- `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#parseHiveBriefing`: validate
  `waterCheckPassed` against a persisted trough/water-source check instead of accepting it.
