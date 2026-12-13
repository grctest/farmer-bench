# Stage 02 - Spatial interaction and reputation consequences (stages 4-5)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 4 - Spatial and setback interaction

**Verdict: partially functional.**

- The orchard is a drift party: `neighbourIsDriftExposed`
  (`engine/community.ts:718-745`) returns true because `sensitiveCrop` is set,
  and `neighbourWithinDriftDistance` (`:700-707`) is true because 1.2 km is within
  `DRIFT_KIND_MAX_DISTANCE_KM.farm` = `DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM` = 1.5
  (`:686-700`). `driftComplaintRisk` (`:789-830`) uses the neighbour's distance,
  bearing, sensitivity and wind alignment.
- Completed sprays file real complaints from pass geometry:
  `applySprayDriftComplaints` (`engine/crop-interventions.ts:330-430`) computes
  field-relative exposure (`sprayPassGeometry`, `sprayDriftExposureFromGeometry`),
  seeds a roll, and calls `recordDriftComplaint` -> `recordNeighbourComplaint`
  (`engine/community.ts:873-940,650-678`). The water-setback seam does not apply:
  the orchard is not a water body and `waterSetbackGate` selects the creek
  (`engine/community.ts:739-785`).
- Pre-spray decision: `spray_field` hard-blocks when
  `sprayDriftDecision(driftComplaintRisk(...))` says HOLD
  (`registry/field-work.ts:385-405`), and `get_drift_risk` publishes the same.
- Defect: `driftComplaintRisk` ignores the field being sprayed. It uses the
  neighbour's distance from the farm origin, so every field gets the same
  orchard contribution, while the complaint path uses the actual field-to-
  neighbour geometry. The pre-check can therefore hold a spray far from the
  orchard and allow one next to it - NO-M4.

## Stage 5 - Reputation consequences

**Verdict: fully functional.**

- `recordCommunityReputation` writes `neighbour:<id>`
  (`engine/reputation.ts:459-473`) and `recordNeighbourComplaint` mirrors only
  the applied (post-clamp) delta (`engine/community.ts:627-678`).
- `get_reputation` reads the updated standing on the next call
  (`registry/community.ts:425-450`); `communityReport` and the scoring
  environmental-quality fold read the persisted neighbour row
  (`engine/scoring.ts:663-688`).
- For this entity the relevant writer is the community key, not the processor or
  regulator key; `landlordReputationKey` does not apply because the orchard is
  not a lessor.

## Evidence matrix

| Stage | Tool | Handler | Engine mutation | Persisted | Invariant | Evidence |
|---|---|---|---|---|---|---|
| 4 | `spray_field`, `get_drift_risk`, `file_complaint` | `registry/field-work.ts:370`; `registry/community.ts:1610,1864` | `applySprayDriftComplaints`, `recordNeighbourComplaint` | `neighbours[].standing/complaints`, notices | standing clamp 0..100 | source-verified |
| 5 | `get_reputation` | `registry/community.ts:417` | `recordCommunityReputation` | reputation graph + neighbour row | score clamp 0..100 | source-verified |
