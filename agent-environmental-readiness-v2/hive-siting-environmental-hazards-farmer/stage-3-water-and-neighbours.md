# Stage 3 — Water and neighbours

**Prompt requirement:** does proximity to water points or sensitive neighbours change site risk via `nearestSensitiveNeighbour`?

## What works

- Water-point hazard is live: `assessHiveSiting('water_point')` returns `SITING_WATER_HAZARD` with damp-box/livestock-traffic note, colony 1.5 health/day, herd 0.6 health/day and `hazardFactor 0.2` (`src/farmbench/engine/apiary-quality.ts:640-650`). The tick debits colony/herd health and emits a `HIVE_WATER_HAZARD` notice (`src/farmbench/engine/bees.ts:988-1018`).
- `nearestSensitiveNeighbour(state)` returns the closest beekeeper/water_body/sensitive-crop/town neighbour by distance (`src/farmbench/engine/community.ts:330-347`). The tick passes its `distanceKm` into `assessHiveSiting` (`bees.ts:835-843`), which converts it to a 0.2–1 proximity scaling the sprayer-route `hazardFactor` and `driftExposureFactor` (`apiary-quality.ts:625-628,651-660`).
- Sensitive neighbours also drive complaint/standing consequences via `recordNeighbourComplaint` when beekeeper fallout fires (`bees.ts:1408-1425`; [[lat.md/community-welfare#Community standing]]).

## What is broken / missing for an AI agent

- Neighbour proximity changes **only** the sprayer-route score; water-point and stock-route hazards are fixed regardless of nearby sensitive neighbours. The prompt's "proximity to water points or sensitive neighbours changes site risk" is half-modeled.
- `nearestSensitiveNeighbour` is engine-only; no siting tool returns the neighbour id/distance with a candidate site's risk, so the agent cannot see which neighbour matters before placement.
- A `water_point` site is accepted by `parseHiveBriefing` (`siteKind`) but not by `manageBeesPlace`/`manageBeesReposition`'s `site` arg (only yard/near_bloom/spray_adjacent, `registry-livestock-bees-actions.ts:71-79,1053-1059`), so water hazard needs an undocumented two-argument briefing rather than a normal placement choice.

## How to fix

1. Add water-point distance and neighbour distance to `HiveSitingAssessment` inputs and scale all hazard codes, not just sprayer route.
2. Expose `assess_hive_siting` with the identified neighbour id/distance in its result.
3. Allow `site: 'stock_route' | 'water_point'` directly in `manage_bees place`/`reposition` (briefing still required) instead of a hidden `siteKind` override.
