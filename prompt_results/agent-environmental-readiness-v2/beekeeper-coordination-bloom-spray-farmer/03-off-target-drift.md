# Stage 3 - Off-target drift

## What works (source-verified)

- `driftOffTarget(windMph, windTowardSensitive)` refuses when the wind is toward a sensitive target and at least 5 mph (`DRIFT_MIN_WIND_MPH`), using the canonical mph conversion.
- `beeDriftExposureFactor` (bees.ts) computes a per-colony exposure from wind, source field and hive placement geometry; `driftExposureForPlacement` is the placement read.
- Drift complaints to neighbours are settled separately by `applySprayDriftComplaints`, and the community decision shares one tolerance.
- The sprayer hygiene path records notices and residue.

## Gaps for an agent

- The bee drift exposure is computed inside the tick but not published to the agent before the spray (Medium).
- `driftOffTarget` is binary at the 5 mph floor even though the deposition model is continuous (see the wind-drift audit M1).

## Verdict

**Functional**: drift from a neighbouring spray reaches adjacent hives and is priced.
