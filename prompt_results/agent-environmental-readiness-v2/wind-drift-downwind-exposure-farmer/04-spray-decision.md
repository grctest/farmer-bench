# Stage 4 - Spray decision

## What works (source-verified)

- `src/farmbench/engine/application-constraints.ts#sprayDriftDecision({risk, tolerance})`
  returns `proceed` with a detail string when risk <= tolerance (default
  `DRIFT_RISK_TOLERANCE = 0.35`) and a `DRIFT_RISK_EXCEEDED` hold otherwise. It
  is wired into field work and observation (prompt note W-01 resolved;
  `community.ts#sprayDriftDecision` delegates to it with
  `SPRAY_DRIFT_RISK_TOLERANCE` 0.25, mapping to `PROCEED`/`HOLD`).
- `driftOffTarget(windMph, windTowardSensitive)` is the binary label floor:
  5 mph (`DRIFT_MIN_WIND_MPH`) toward a sensitive target.
- `windMphFromMs` with `MPH_PER_MS = 2.2369362920544` is the one unit conversion
  (W-06 resolved).
- A spray work order is refused when the label gate blocks; a proceed-with-risk
  is booked with priced warnings.

## Gaps for an agent

- **Two authorities for one decision.** The label gate is binary
  (`driftOffTarget`: wind >= 5 mph AND toward sensitive), while the community
  decision is continuous (risk > 0.25/0.35). The agent can be told "proceed" by
  one readout and "hold" by the other, with different tolerances (0.25 vs 0.35)
  (Medium; the prompt's High caveat about disagreeing authorities, narrowed).
- The agent cannot see the risk number that the decision uses before committing
  the order (Low).

## Verdict

**Reachable and functional**; the authorities do not agree on one curve.
