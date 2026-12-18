# Stage 4 - Spray decision

## What works (source-verified)

- `spray_field` now runs a continuous pre-spray gate:
  `sprayDriftDecision({risk: driftComplaintRisk(state, weather, cropId)})`
  with the default `DRIFT_RISK_TOLERANCE = 0.35`; a hold returns
  `PRECONDITION_FAILED` with `DRIFT_RISK_EXCEEDED`, risk, tolerance and
  `enablingTool: 'get_drift_risk'` (field-work.ts 382-416;
  application-constraints.ts 29-66).
- `get_drift_risk` (community order 91) is the advisory counterpart and
  returns `driftComplaintRisk` plus `sprayDriftDecision` at
  `SPRAY_DRIFT_RISK_TOLERANCE = 0.25` (community.ts 1901-1971, 1031-1052).
- `driftOffTarget(windMph, windTowardSensitive)` remains the binary label
  floor at `DRIFT_MIN_WIND_MPH = 5` (application-constraints.ts 18, 461-467);
  in the default strict policy `WIND_SPEED`/`DRIFT_OFF_TARGET` are hard blocks
  (work-order-label-checks.ts 265-287).
- `MPH_PER_MS` / `windMphFromMs` exist as a named conversion
  (application-constraints.ts 20-27).

## Gaps for an agent

- **Two tolerances for one hazard**: `get_drift_risk` can say HOLD while
  `spray_field` proceeds, and the gate ignores the planned `bufferM` the
  advisory prices (WD-M1, prior M1).
- **Direction convention is inverted in the continuous gate**: the hold uses
  `driftComplaintRisk`'s "from" convention, while the label gate and
  deposition use "toward" (WD-H1).
- **The gate is field-blind**: every field gets the same risk (WD-M5).
- **The gate is booking-only**: activation and the contractor spray path skip
  it (WD-M7).
- **The order preview has no risk number** (WD-M3, prior M3).
- `get_spray_stop_status`, named as the enabling tool for spray legality, has
  no drift fields (WD-M8).
- `spray_field` advertises `driftOverride`, which nothing reads (WD-L5).

## Verdict

**Reachable and functional as a gate**, but the three authorities (binary
label, 0.25 advisory, 0.35 gate) still disagree, and the continuous one is
inverted relative to the documented wind convention. See WD-H1, WD-M1,
WD-M3, WD-M5, WD-M7.
