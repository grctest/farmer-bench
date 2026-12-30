# 05 — Drift exposure

## Scope

`driftDepositionFactor` and `createApiarySystem` spray drift: does drift actually poison colonies at a bad site, and does it vary with site and weather?

## Design intent

- `lat.md/weather.md` — `driftSetbackDistanceM` widens the buffer by `max(0, windMs - 5) * 6` m; `driftDepositionFactor` returns zero inside the buffer or more than 60° off downwind, then decays with distance and scales with wind up to 12 m/s.
- `lat.md/community-welfare.md` — `recordDriftComplaint` and `driftComplaintRisk` raise complaints by neighbour sensitivity and distance; drift damages standing.
- `lat.md/compliance-trade.md` — spray label gate (`DRIFT_MIN_WIND_MPH = 5`) and the sprayer hygiene pollinator notice.

## Source map

- `src/farmbench/engine/weather.ts#driftDepositionFactor`, `#driftSetbackDistanceM`
- `src/farmbench/engine/bees.ts#beeDriftExposureFactor` — placement standoff (`yard` 1200 m, `near_bloom` 450 m, `spray_adjacent` 90 m) + seeded geometry jitter.
- `src/farmbench/engine/bees.ts:1300-1348` — the drift roll and health loss.
- `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` — the siting-proximity drift readout used by `get_apiary_quality` and observation.
- `src/farmbench/engine/observe-views.ts#driftGeometryReadout` — field-level drift geometry.

## What works (runtime-probed, seed 1)

- `driftDepositionFactor` varies correctly with wind, distance and bearing:

| windMs | bufferM | 500 m downwind | 1500 m downwind | crosswind 500 m | inside buffer |
|---|---|---|---|---|---|
| 2 | 30 | 0.375 | 0.125 | 0 | 0 |
| 5 | 30 | 0.488 | 0.163 | 0 | 0 |
| 8 | 48 | 0.600 | 0.200 | 0 | 0 |
| 12 | 72 | 0.750 | 0.250 | 0 | 0 |

- `driftExposureForPlacement` and the seeded `beeDriftExposureFactor` both move with the chosen site. On the windiest day of the year (`day 118`, 12.5 m/s, direction 192°) the exposure is `yard` 0.392, `near_bloom` 0.759, `spray_adjacent` 0.935.
- With an active spray work order and `spray_drift_exposure_probability` forced to 1, `createApiarySystem` poisons the colony (health 80 → 76) and records a drift complaint against the beekeeper neighbour (standing 50 → 38) for all three placements.
- `get_apiary_quality` and `get_observation` publish `driftExposureFactor` / `driftGeometry`; `get_field_status` publishes the field-level `driftGeometry` including `bufferM`, `setbackM`, `depositionFactor` and `windTowardSensitive` before any hive is placed.
- A spray coordinated with a pollinator notice suppresses the drift damage and standing hit (`coordinated` path in `bees.ts`).

## What is broken or missing for an AI agent

1. **[Medium] Exposure magnitude is not priced into the drift roll or the health loss.** `driftProbability` is the constant catalog `spray_drift_exposure_probability` (0.1) and `driftHealthLoss` is the fixed `spray_drift_health_loss_points` (5). The 0.392 / 0.759 / 0.935 exposure values are only a `> 0` gate (plus the spray-adjacent honey fallback). A yard colony and a spray-adjacent colony lose the same health on a triggering day (`runtime-probed`: 80 → 76 for all three).
2. **[Medium] Two drift numbers are published and only one is live.** `driftExposureForPlacement` is the number in `get_apiary_quality` and observation's `driftGeometry.exposureFactor`, while settlement uses `beeDriftExposureFactor` (seeded geometry, weather, standoff). The two differ in basis, so a planner reading `driftExposureFactor` is seeing a proximity heuristic, not the settled drift exposure. `entry.driftExposureFactor` (the settled value) is only echoed by observation, never read by settlement.
3. **[Low] `spray_adjacent` drift hazard is only reachable through the seam fallback.** Because `place ... site: 'spray_adjacent'` does not write `siteKind` (`HS-01`), the only drift penalty on a freshly placed spray-adjacent colony is the `0.15 * driftExposure` fallback inside settlement, and that is zero when no spray order is active.
4. **[Low] Drift is only checked against an active spray order.** `driftExposure` is computed only when `sprayFieldId !== undefined` (the active spray order). A sprayer route vehicle passing near a hive has no continuous exposure model; drift is event-only.
5. **[Low] The drift radius is fixed at 2 km.** `driftDepositionFactor` uses `maxDistance = Math.max(distance, maxDistanceM ?? 2_000)` → any hive more than 2 km from the field gets zero exposure; the `yard` standoff (1.2 km) plus the 2 km cap makes site choice a binary inside/outside-radius decision.

## Fix

- Scale the poison probability and/or health loss by `driftExposure` in `src/farmbench/engine/bees.ts:1305-1335` (e.g. `driftProbability * driftExposure`, or `driftHealthLoss * (0.5 + 0.5 * driftExposure)`).
- Make `get_apiary_quality` publish the settled `entry.driftExposureFactor` when present, and label `driftExposureForPlacement` as a proximity estimate (or unify the two).
- Write `siteKind` from `site` on place (see HS-01) so `SITING_SPRAYER_ROUTE` is reachable.
- Document the 2 km cutoff in `lat.md/weather.md` or expose `maxDistanceM` as a published constant.
