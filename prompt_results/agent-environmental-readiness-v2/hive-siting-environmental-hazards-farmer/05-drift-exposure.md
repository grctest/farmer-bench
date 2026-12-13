# Stage 5 - Drift exposure

Question: does `driftDepositionFactor` and the apiary spray-drift path actually poison colonies at a bad site, and do the published exposure values match the damage roll?

Evidence class: source-verified. Runtime: not re-probed.

## The two models

**A. Siting assessment (published, not rolled).**
`src/farmbench/engine/apiary-quality.ts:750-802` computes `driftExposureFactor` as `neighbourProximity(distance)` only for `spray_adjacent` (line 787; helper `src/farmbench/engine/apiary-quality.ts:814-821`). It is surfaced by `assess_hive_siting` (`src/farmbench/tools/registry/quotes.ts:1183-1192`), recomputed for reads from `entry.placement` (`src/farmbench/engine/observe-views.ts:3722-3737`, `src/farmbench/tools/registry/foundation.ts:867-870`), and is never consumed by the drift roll.

**B. Drift damage roll (consumed).**
`src/farmbench/engine/bees.ts:204-262` (`beeDriftExposureFactor`) computes geometry from the spray source field, wind speed and direction, a per-colony seeded bearing jitter and a placement standoff (`BEE_DRIFT_STANDOFF_M`, `src/farmbench/engine/bees.ts:197-201`: yard 1200 m, near_bloom 450 m, spray_adjacent 90 m) through `driftDepositionFactor` (`src/farmbench/engine/weather.ts:1624-1657`) and `driftSetbackDistanceM` (`src/farmbench/engine/weather.ts:1659-1672`). The roll at `src/farmbench/engine/bees.ts:1210-1246` requires an active spray order on a field, a fresh day, no pollinator coordination, a positive geometry and a 10% draw (`spray_drift_exposure_probability`, `src/farmbench/catalog/data/apiary/apiary.json:29`); a hit costs 5 health points (`spray_drift_health_loss_points`, line 30) and can damage beekeeper standing (`beekeeperFallout`, `src/farmbench/engine/apiary-quality.ts:1009-1026`).

## What works

- Drift deposition is a real geometry: zero inside the setback buffer or beyond 90 degrees off downwind, `cos^2` direction taper, distance decay and a wind term (`src/farmbench/engine/weather.ts:1624-1657`).
- Placement changes the standoff, so `yard` vs `spray_adjacent` changes the computed deposition (`src/farmbench/engine/bees.ts:197-201,232-262`).
- A hit reduces health and can file a neighbour complaint (`src/farmbench/engine/bees.ts:1226-1246,1930-1945`).
- Coordination suppresses the roll (`pollinatorNoticeActive`, `src/farmbench/engine/bees.ts:1206-1209`).

## What is broken or missing

1. **The two drift models can disagree and the persisted value is the roll's, not the assessment's.** `entry.driftExposureFactor` is written as the roll geometry every tick (`src/farmbench/engine/bees.ts:1528-1529`) and is 0 when no spray order is active; the observation row and `get_apiary_quality` recompute model A from placement, and the siting assessment's own `driftExposureFactor` is never used by the roll. An agent reading `driftExposureFactor` cannot tell which model it sees (HS-05).
2. **Site kind does not drive drift.** The roll keys on `entry.placement`, not on `seam.siteKind`; a colony briefed `spray_adjacent` in the seam but placed `yard` gets yard standoff (and vice versa). The hazard factor and the drift damage are therefore computed from different site descriptions.
3. **Drift only fires while a spray order is active in the same tick.** `sprayOrder` is matched on `status === 'active'` or a completed order whose `lastProgressTick` equals the current tick (`src/farmbench/engine/bees.ts:1096-1103`); a colony next to a field sprayed earlier in the season is not poisoned later.
> Not re-probed: the 10% draw and the resulting health loss were not observed at runtime.

## Fixes

- Feed model A into the roll: use `assessHiveSiting(seam.siteKind, ...).driftExposureFactor` as the severity input to `beeDriftExposureFactor` (its `severity` parameter already exists, `src/farmbench/engine/bees.ts:213`), or delete model A and publish model B as the single authority.
- Key the drift standoff on `seam.siteKind` (falling back to `entry.placement`) so siting and drift share one site description.
- Persist `driftExposureFactor` only from one place and label the basis in the observation row (the existing `driftGeometry.basis` string can name the model).
- Add a calibration note for the 0.1 probability / 5 health points (catalog provenance is `estimate`, confidence `low`).
