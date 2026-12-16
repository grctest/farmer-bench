# Stage 3 - Deposition

## What works (source-verified)

- `src/farmbench/engine/weather.ts#driftDepositionFactor` is continuous and
  validated: zero inside the buffer, a cos^2 directional taper to zero at
  crosswind, linear distance decay over `max(distance, maxDistanceM)` (default
  2,000 m), and a wind push `0.4 + 0.6 * min(1, windMs/12)`, clamped to 0..1.
  It is the "continuous risk" the lens asks for.
- It has real consumers: `applySprayDriftComplaints`
  (`crop-interventions.ts` line 294 via `sprayDriftExposureFromGeometry`),
  bee exposure (`bees.ts` line 251), spray completion (`crop-operations.ts`
  line 1029), and the observation (`observe-views.ts` line 819).

## Gaps for an agent

- The factor is not exposed as a number to the agent before spraying; the
  observation shows the resulting risk/standing, not the deposition estimate
  (Low).
- The default `maxDistanceM` of 2,000 m means beyond 2 km the decay is
  `1 - d/d` = 0 for any d > 2 km (since maxDistance = max(distance, 2000) =
  distance), so deposition is exactly zero past 2 km regardless of wind. That is
  a hard horizon inside an otherwise smooth function (Low).

## Verdict

**Functional**: continuous, bounded, directional, and wired.
