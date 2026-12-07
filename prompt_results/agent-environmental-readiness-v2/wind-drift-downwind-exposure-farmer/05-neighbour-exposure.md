# Stage 5 — Neighbour exposure

Does downwind distance and direction drive a neighbour exposure and complaint
risk signal?

## What works

- `driftComplaintRisk` (`community.ts:743-781`) is continuous:
  `windFactor = clamp(windMs/5, 0, 1.5)`, `proximity = 1/(1 + distanceKm^2)`,
  `alignment = max(0, cos(delta))` between the neighbour bearing and the
  downwind direction, summed over drift-exposed neighbours and capped at 0.9.
  Distance and direction both matter, so it is not a binary gate.
- `neighbourIsDriftExposed` filters to sensitive recipients (water body,
  beekeeper, sensitive crop, town), so exposure is recipient-aware.
- `complaintLikely` (`application-constraints.ts:472`) is an independent binary
  check: toward-sensitive, wind ≥ 5 mph, and distance < 2× buffer.

## What is broken or missing for an AI agent

- **Geometry is farm-level, not source-field-level.** The risk uses the
  neighbour's bearing from the farm origin (`NEIGHBOUR_BEARING_DEG`), not the
  bearing from the sprayed field. `applySprayDriftComplaints` builds a
  field-source target for deposition (`crop-interventions.ts:380-386`) but then
  calls `driftComplaintRisk` without that geometry, so the probability and the
  risk use different geometry.
- **`complaintLikely` and `driftComplaintRisk` disagree by construction**:
  one is binary on 5 mph + 2×buffer, the other continuous with a 0.25/0.35
  tolerance. The agent gets two different "will there be a complaint" answers.
- **Unknown direction overstates risk** (alignment forced to 1).
- **The risk is capped at 0.9**, so even a direct downwind hit at close range never reports certainty.

## Fix

1. Compute per (sprayed field, neighbour) bearing and distance and use it for
   both deposition and risk.
2. Retire `complaintLikely` or make it a thin wrapper over the continuous risk.
3. Flag unknown direction; reconsider the 0.9 cap.
