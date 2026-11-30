# Stage 3 — Water and neighbours (hive-siting farmer)

Verdict: **Partial** — both hazards exist, but neighbour distance only changes sprayer risk (`F41-03`).

## What works

- **[S]** Water-point siting is a first-class hazard: `SITING_WATER_HAZARD` at `apiary-quality.ts:694-703` prices 1.5 colony-health points/day and a 0.2 honey/value hazard factor ("damp boxes and competing livestock traffic"). The old "no water hazard represented" finding is resolved.
- **[S]** `community.ts#nearestSensitiveNeighbour:612` targets the affected neighbour, and `DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM` (1.5 km) with wind/proximity factors drives complaint risk (`lat.md/community-welfare.md#Community standing`).
- **[S]** `bees.ts:984-992` passes the neighbour distance into `assessHiveSiting` on every tick, so sites are re-scored as standing/neighbour state changes.

## What is broken / missing for an AI agent

- **[S]** The distance is consumed only by the sprayer-route branch (`apiary-quality.ts:711-712`); stock and water remain distance-blind (`F41-03`). A careful agent cannot reduce those hazards by moving away from a sensitive neighbour.
- **[S]** No status or observation field names the neighbour that drove the score, so the agent cannot explain or verify a high hazard reading.

## Fix

Weight stock/water factors by the same `proximity` term and publish the neighbour id/distance in the assessment and in `get_apiary_quality`.

## Evidence

[S] `src/farmbench/engine/apiary-quality.ts:679-714`, `src/farmbench/engine/bees.ts:984-992`, `src/farmbench/engine/community.ts:612`, `lat.md/community-welfare.md#Community standing`. [R] stock factor unchanged 0.25 → 0.25 between 0.5 km and 5 km.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial (`F41-03`)** against current source: stage 'Water and neighbours'. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `MAX_FIELD_SETBACK_M`, `fieldSetbackDistancesFromFeatures`, `WATER_SETBACK_MIN_DISTANCE_M`, `waterSetbackGate`. Leading caveat: [High] no 365-day siting profit lens exists and `manage_bees place` still leaves a stale `siteKind`.
