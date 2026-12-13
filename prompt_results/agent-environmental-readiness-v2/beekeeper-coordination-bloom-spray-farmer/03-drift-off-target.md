# Stage 3 - Off-target drift: does drift from a spray reach adjacent hives?

Verdict: **WORKS** at the label gate and in the apiary drift roll, with a geometry caveat.

## Evidence

- `driftOffTarget(windMph, windTowardSensitive)` (`application-constraints.ts`
  463-471) refuses an application when the wind is toward a sensitive target
  at or above `DRIFT_MIN_WIND_MPH`; it is part of `checkApplicationLabel`
  (531-537) and the full-scan reasons (1495).
- The direction is real: `work-order-label-checks.ts` 150-162 compares the
  weather wind bearing with the nearest neighbour's labelled bearing (45-degree
  tolerance) rather than a caller claim.
- If a spray proceeds, `createApiarySystem` computes
  `beeDriftExposureFactor` (`bees.ts` 204-263) from the spray field, wind,
  colony placement standoff (`BEE_DRIFT_STANDOFF_M` 197-201), a seeded jitter
  and `driftDepositionFactor`; a roll at
  `spray_drift_exposure_probability` (0.1) applies
  `spray_drift_health_loss_points` (5) health loss unless coordinated
  (`bees.ts` 1210-1255).

## What is broken for an agent

- The drift geometry uses the colony's **placement** standoff, not the actual
  distance between the hive seam field and the sprayed field. A colony placed
  `yard` is modelled 1,200 m downwind even if its seam field is adjacent to the
  spray field. The observation's `nearestTargetDistanceKm` is for neighbours,
  not the spray source (`observe-views.ts` 3698-3748).
- The label gate's sensitive-target direction uses the nearest neighbour
  bearing, not the apiary/hive location, so wind toward the agent's own hives
  is only caught if a neighbour coincides.

## Fix

- Use the actual hive seam field location (`fieldLocationFromId`) as the drift
  target and the sprayed field as the source, and include apiary seams in the
  sensitive-target set for `windTowardSensitive`.
