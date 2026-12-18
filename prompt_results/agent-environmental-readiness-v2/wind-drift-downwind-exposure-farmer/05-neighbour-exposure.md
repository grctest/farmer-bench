# Stage 5 - Neighbour exposure

## What works (source-verified)

- `driftComplaintRisk` is continuous in wind speed and distance:
  `proximity = 1/(1+d²)`, a wind factor capped at 1.5, sensitivity by neighbour
  kind (water 1.0, sensitive/beekeeper 0.9, farm 0.7, town 0.5), an optional
  buffer mitigation capped at 50%, and a 0.9 cap (community.ts 981-1029).
- `neighbourIsDriftExposed` bounds exposure by kind-specific adjacency
  (1.5 km farm/beekeeper/water, 3 km town) and crop match (community.ts
  860-911).
- `applySprayDriftComplaints` builds each neighbour's target from the field
  source plus bearing and distance, computes deposition, skips below the 0.02
  floor, rolls a seeded `uniform` on the `weather` stream keyed by order and
  neighbour, halves the odds for same-day `spray_guard` cover, and files a
  complaint (crop-interventions.ts 344-438; task-assignments.ts 264-274).
- `get_drift_risk` exposes the risk and the neighbour report to the agent
  (community.ts 1901-1971).

## Gaps for an agent

- The alignment term is 180 degrees off the documented wind convention
  (WD-H1): an east wind raises risk for the west neighbour.
- The risk is field-independent while settlement is field-relative (WD-M5).
- The per-neighbour deposition, roll and probability are not returned; only
  the resulting complaint notice is (WD-M3 is the preview side; the settlement
  side still returns no exposure number).
- `get_drift_risk` cannot carry `cropId`/`bufferM`, and its declared
  `distanceToSensitiveM` is unread (WD-M4).
- The wind-widened buffer can zero exposure for the closest neighbours
  (WD-H3).

## Verdict

**Exposed, reachable and consequential**, but the wind alignment is inverted
and the agent cannot see the per-neighbour exposure that decided a complaint.
See WD-H1, WD-H3, WD-M4, WD-M5.
