# Stage 6 - Consequence

Question: do complaints actually mutate community standing and feed back into future operations?

## Settlement path (`crop-interventions.ts#applySprayDriftComplaints`)

At completed-spray settlement:

1. Geometry comes from `sprayPassGeometry` (field weather at the applied day, label/ticket buffer, source = field centroid).
2. For each drift-exposed neighbour, `factor = sprayDriftExposureFromGeometry(...)` (deposition).
3. A seeded roll on the `weather` stream keyed by `drift:<order>:<neighbour>` decides a complaint when `roll <= min(1, factor * 1.5 * driftCover * driftMultiplier * (1 + risk))`, where `risk = driftComplaintRisk(...)` and `driftCover` is the same-day spray-guard cover factor.
4. A filed complaint calls `community.ts#recordDriftComplaint` with `sprayComplaintMagnitude(factor * (1 + risk))`, which persists a `drift` complaint on the neighbour through `recordNeighbourComplaint`, clamps the magnitude to 0.5..1.5, and returns the standing debit and the post-complaint terms multiplier.
5. A `SPRAY_DRIFT_COMPLAINT` notice is appended once per order/neighbour id.

## Does standing mutate?

Yes. `complaintStandingDelta('drift', magnitude)` is `-max(1, round(12 * eventMagnitude('neighbour_drift_complaint','medium') * scale))` - a 6-9 point debit at the published magnitude band - persisted on the neighbour record. Standing is clamped 0..100 from a 50 baseline, banded, and priced into neighbour terms by `communityStandingMultiplier` (`0.95 + standing/1000`) and `communityTermsMultiplier` (0.001 per point from 50). The persisted debit equals the returned delta, so the chain cannot diverge.

## Feedback into future operations

- Neighbour sale terms and the community multiplier read the persisted standing.
- The spray operation itself is only repriced when `sprayStandingPricingEnabled` is on: `tools/work-order-planning.ts#pricedSprayStandingMultiplier` stamps a spray bill multiplier then (WD-07). By default the feedback stops at the neighbour/market layer.
- A spray guard (same-day assignment) halves the complaint odds at this call site.

## Problems

- The complaint probability combines a deposition leg and a risk leg that use opposite wind conventions (WD-01), so the neighbour most likely to complain is not reliably the downwind one.
- The probability is settled from field weather while the booking decision used regional weather (WD-02).
- Complaint notices are per order/neighbour, so a repeated spray on the same order cannot double-file; but the settlement roll is keyed by absolute day, so the same neighbour can be charged on different days normally.

## Stage verdict

Standing mutation: real. Feedback loop: real but partly opt-in.
