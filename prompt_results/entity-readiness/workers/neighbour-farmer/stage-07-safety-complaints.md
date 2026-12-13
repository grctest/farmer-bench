# Stage 7 - Safety, complaints and health of the relationship

Stage verdict: **Partially functional**.

Drift events become persisted complaints that lower standing and reputation, and both sides have complaint tools. Neighbour notification before a spray and the statutory water setback are not enforced.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Drift risk | [[src/farmbench/engine/community.ts#driftComplaintRisk]] (789-827), exposed by `get_drift_risk` (registry/community.ts:1864-1920) with caller wind values ignored.
| Complaint from a spray | `recordDriftComplaint` rolled after a completed spray (crop-interventions.ts:360-430) -> `recordNeighbourComplaint` -> `adjustNeighbourStanding` + reputation.
| File / respond | `file_complaint` (registry/community.ts:1610-1660) and `respond_to_complaint` (1748-1860) with specific codes.
| Escalation | Each complaint increments `neighbour.complaints` and lowers standing further; terms worsen monotonically.
| Notification | No `notify_neighbour` step exists in the spray path; only apiary `notifyPollinators` (sprayer-hygiene.ts:775-807) and community notice actions.
| Water setback | `waterSetbackGate` is called only by the `get_drift_risk` readout (registry/community.ts:1912) - **NF-06**.

## Findings

- **NF-01 (Medium)** - neighbour notification before spraying near sensitive ground is not a gate.
- **NF-06 (Low)** - the 30 m water setback is advisory (readout only).
