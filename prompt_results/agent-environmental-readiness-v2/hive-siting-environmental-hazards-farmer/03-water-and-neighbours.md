# Stage 3 — Water and neighbours

Question: does proximity to water points or sensitive neighbours change site risk?

## What works

- **source-verified** `src/farmbench/engine/apiary-quality.ts#assessHiveSiting` scores
  `water_point` as its own `SITING_WATER_HAZARD` (`:820-831`), and the prompt's claim that the
  water-point hazard is resolved holds for the engine branch.
- **source-verified** `src/farmbench/engine/community.ts#nearestSensitiveNeighbour`
  (`:1148-1166`) feeds `neighbourDistanceKm` into both the siting quote
  (`quotes.ts:1177-1183`) and the settlement (`bees.ts:1182-1190`), so proximity to a
  beekeeper/water body/sensitive crop/town does scale the hazard and (for spray-adjacent) the
  preview drift.
- **source-verified** the post-remediation water authorities exist:
  `community.ts#WATER_SETBACK_MIN_DISTANCE_M` (30 m) and `#waterSetbackGate`
  (`:913-952`) report `requiredM`, distance and a violation flag on the `get_drift_risk`
  tool (`tools/registry/community.ts:1904`, `:1961-1964`); `water-rights.ts#MAX_FIELD_SETBACK_M` (1000 m),
  `#boundedFieldSetback` and `#fieldSetbackDistancesFromFeatures` (`:1494-1532`) bound the
  field distances written by `set_field_setbacks` (`tools/registry/water.ts:592-612`).

## What is broken or missing

- **source-verified** hive siting never reads the new water authorities: `apiaryGeographyFromLandscape`
  (`apiary-quality.ts:660-684`) uses only the seam (`waterCheckPassed === true ||
  siteKind === 'water_point'` → `waterDistanceKm = 0`), and `assessHiveSiting` never reads
  `field.distanceToWaterM` or `waterSetbackGate`. The bounded field setback is therefore a
  second, unconnected water-distance authority.
- **source-verified** the water-point label is double-signed: it gives the *best* water-access
  factor (`geographyForageFactor`, `:619-622`, water distance 0 → factor 1) while debiting a
  hazard. Both may be defensible, but the readout is self-contradictory and the hazard
  magnitude is unrelated to water distance.
- **source-verified** `waterCheckPassed` is a caller boolean accepted directly by
  `parseHiveBriefing` (`registry-apiary-upkeep.ts:42-48`); the only state-derived writer is
  `stand_upkeep` (`:392-414`, after a paid fee). `place` can therefore self-certify water
  access, which then improves the forage factor.
- **source-verified** neighbour defaults diverge: with no sensitive neighbour, settlement
  calls `assessHiveSiting` without a distance → `neighbourDistanceKm = 0` → proximity 1
  (maximum hazard), while `assess_hive_siting` defaults to 5 km → the 0.2 floor
  (`quotes.ts:1178-1182`), and `get_apiary_quality`'s preview passes `undefined` → proximity 1
  (`foundation.ts:792-802`, `:888-891`). The quality preview also filters neighbours
  differently (it drops `town` and the `waterBody` flag that `nearestSensitiveNeighbour`
  keeps).

## Fix

- `src/farmbench/engine/apiary-quality.ts#apiaryGeographyFromLandscape`: derive water distance
  from `field.distanceToWaterM` (or `waterSetbackGate`) and use the same number for access and
  for the water hazard; stop crediting `siteKind === 'water_point'` as zero distance.
- Add one resolver, e.g. `hiveNeighbourDistanceKm(state)`, used by settlement, the quote tool
  and both readouts, with a documented no-neighbour sentinel.
- `registry-apiary-upkeep.ts#parseHiveBriefing`: reject `waterCheckPassed: true` unless a stand
  or trough water source exists (or charge the stand-upkeep fee).
- Document the two water notions (drinking water for the colony vs setback from the creek) in
  the `manage_bees` description.
