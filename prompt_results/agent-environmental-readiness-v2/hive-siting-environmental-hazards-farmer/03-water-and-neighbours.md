# 03 — Water and neighbours

## Scope

Does proximity to water points or sensitive neighbours change site risk? (`nearestSensitiveNeighbour`, `WATER_SETBACK_MIN_DISTANCE_M`, `waterSetbackGate`.)

## Design intent

- `lat.md/community-welfare.md` — `nearestSensitiveNeighbour` targets the affected neighbour; complaints and `driftComplaintRisk` are raised by neighbour sensitivity and distance (`DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM = 1.5 km`, proximity `1/(1 + distance²)`).
- `lat.md/weather.md` — drone/spray setback and field drift geometry.
- `lat.md/compliance-trade.md` — spray label gates and the shared outlet refusals.

## Source map

- `src/farmbench/engine/community.ts#nearestSensitiveNeighbour`
- `src/farmbench/engine/community.ts#waterSetbackGate`, `#WATER_SETBACK_MIN_DISTANCE_M`
- `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`, `#MAX_FIELD_SETBACK_M`
- `src/farmbench/engine/apiary-quality.ts#assessHiveSiting` (uses `neighbourDistanceKm`)
- `src/farmbench/engine/bees.ts:1280` (passes `nearestSensitiveNeighbour(state).distanceKm`)
- `src/farmbench/engine/observe-views.ts` `projectApiaryBlocks` (nearest exposed neighbour distance → `driftExposureForPlacement`)

## What works (runtime-probed, seed 1)

- `nearestSensitiveNeighbour(state)` returns `neighbour-creek` (`water_body`, 0.4 km) on the opening farm. It filters to exposed kinds (`beekeeper`, `water_body`/`waterBody`, `sensitiveCrop`, `town`) inside the drift radius, sorts by distance then id.
- The apiary settlement path passes that distance into `assessHiveSiting`, so hazard magnitude falls as the nearest sensitive neighbour recedes: stock-route hazard 0.23 at 0.4 km vs 0.05 at 10 km (`runtime-probed` engine inputs).
- `get_apiary_quality` reports `driftExposureFactor` for a `spray_adjacent` placement weighted by `neighbourProximity` of the nearest exposed neighbour (`0.92` for 0.4 km).
- `waterSetbackGate(state, 'F-001')` resolves the creek neighbour (400 m), compares against 30 m and returns `violation: false` — a live, state-derived field-setback gate.
- Observation surfaces `windTowardSensitive` and a `neighbour`-based drift geometry per field.

## What is broken or missing for an AI agent

1. **[Medium] The water-point hive hazard is not connected to water state.** `SITING_WATER_HAZARD` fires only when the caller passes `siteKind: 'water_point'`. No read consumes `field.distanceToWaterM`, the creek neighbour, `waterSetbackGate`, or `fieldSetbackDistancesFromFeatures` to decide that a hive is at a water point. The remediation added a real water gate for field work, but apiary siting does not use it.
2. **[Medium] `nearestSensitiveNeighbour` affects hazard magnitude but not standing.** A colony sitting on a stock route near a neighbour never creates a complaint or drops that neighbour's standing; only drift does (`beekeeperFallout`, `recordDriftComplaint`). The prompt's "sensitive neighbours" leg is therefore only a distance scalar in the hazard formula.
3. **[Medium] Water-point / stock-route hazard magnitude uses neighbour proximity.** The hazard scaling (`0.2 * neighbourProximity`, `0.25 * neighbourProximity`) makes these hazards depend on the nearest sensitive neighbour rather than on the water feature or the stock route itself.
4. **[Low] `waterSetbackGate` is not exposed on a read.** It is only surfaced inside the community tool payload (`src/farmbench/tools/registry/community.ts:2007`), not in `get_field_status` or `get_apiary_quality`, so the agent cannot correlate a field's setback state with a candidate hive site.
5. **[Low] `nearestSensitiveNeighbour` only counts `distanceKm` to a drift-radius filter.** A neighbour beyond the 1.5 km drift radius is ignored by `nearestSensitiveNeighbour`, while `assessHiveSiting`'s `neighbourDistanceKm` uses a 5 km proximity ramp and a 0.2 floor — the two radii are unrelated.

## Fix

- Derive a water-point site from state: in `assessHiveSiting` or its caller, compute distance to water from `field.distanceToWaterM` / `waterSetbackGate` and flag a `SITING_WATER_HAZARD` when it is inside a published apiary buffer (e.g. `WATER_SETBACK_MIN_DISTANCE_M` or a dedicated apiary buffer).
- Rename/reweight the water and stock hazard to be driven by the hazard feature (water distance, stock-traffic flag) rather than neighbour proximity.
- Surface `waterSetbackGate` in `get_field_status` and document it in `lat.md/community-welfare.md`.
- If neighbourhood complaints are in scope for siting, add a neighbour-standing effect for `SITING_STOCK_HAZARD` / `SITING_WATER_HAZARD`, or document explicitly that only drift complains.
- Unify the drift radius (`DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM`, 1.5 km) with the siting proximity ramp (5 km) or publish why they differ.
