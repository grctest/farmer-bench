# Stage 5 - Proximity: are complaints spatially and causally plausible?

## What works (source-verified)

- `nearestSensitiveNeighbour` orders neighbours by distance (then id) and filters sensitive ones
  (`src/farmbench/engine/community.ts#nearestSensitiveNeighbour`).
- Drift exposure is distance- and kind-aware: `DRIFT_KIND_MAX_DISTANCE_KM` gives 1.5 km for farms,
  beekeepers and water bodies, 3 km for towns, food banks and co-ops, and
  `neighbourWithinDriftDistance`/`neighbourIsDriftExposed` gate the complaint
  (`#DRIFT_KIND_MAX_DISTANCE_KM`, `#neighbourIsDriftExposed`).
- Drift risk uses wind direction, distance and neighbour sensitivity
  (`#driftComplaintRisk`), and the water-setback gate has a named neighbour id and minimum
  distance (`#WATER_SETBACK_NEIGHBOUR_ID`, `#WATER_SETBACK_MIN_DISTANCE_M`).
- Causal signals choose a kind-appropriate target (town for noise, closest farm/town for
  trespass, nearest sensitive otherwise) (`complaintTargetForKind`).

## What is broken or missing

- **Catalog event complaints bypass the spatial targeting.** In `applyCommunityComplaintEvents`,
  only drift and runoff use `nearestSensitiveNeighbour`; odour, noise, trespass and crop damage
  go to `neighbours[0]`. That is not spatially plausible for noise (should be the town) or
  trespass (should be the closest neighbour).
- Odour and runoff are not distance-weighted: a neighbour 20 km away is as likely as one at the
  fence line once selected.
- The `wildlifeAlerts` path is a separate alert list; it is not reconciled with the complaint
  target selection.

## How to fix

1. Route every complaint through `complaintTargetForKind` (and distance-weight the magnitude).
2. Add a max distance per complaint kind, mirroring the drift table.
3. Reconcile wildlife alerts with the crop-damage complaint target.
