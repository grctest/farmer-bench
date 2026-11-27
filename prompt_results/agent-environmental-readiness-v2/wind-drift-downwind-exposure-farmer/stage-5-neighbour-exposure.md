# Stage 5 — Neighbour exposure

**Verdict: Functional.** Complaint risk is continuous in wind speed, direction and neighbour distance/sensitivity, and is published both as an advisory and as a settlement input.

## Design intent

`lat.md/community-welfare#Community standing` says `driftComplaintRisk` raises complaints by neighbour sensitivity and distance, with wind factor capped at 1.5 and proximity `1/(1+d²)`.

## Traced caller chain

`community.ts#driftComplaintRisk:571-609` → called by `get_drift_risk` (`registry/community.ts:1653-1657`) for perception and by `applySprayDriftComplaints` (`crop-interventions.ts:310-321`) for the realized complaint roll.

## What works (source-verified)

- Risk sums, for each drift-exposed neighbour, `0.6 × sensitivity × proximity × (0.4 + 0.6 × windFactor) × alignment`, where `windFactor = clamp(windMs/5, 0, 1.5)`, proximity `1/(1+distanceKm²)`, and alignment is `cos` of the bearing difference from the downwind direction (`community.ts:585-608`); the result is capped at 0.9.
- Neighbour sensitivity is graded by kind (water 1, beekeeper/sensitive crop 0.9, town 0.5, farm 0.7) and adjacency is bounded at 1.5 km (`community.ts:589-596,565`).
- `[runtime-probed]` Seed-1 wind varies continuously, so risk varies without a binary threshold.

## What is broken / missing for an AI agent (source-verified)

- `neighbourIsDriftExposed` (`community.ts:553-568`) treats *all* beekeepers, water bodies, sensitive crops and towns as exposed regardless of bearing; direction enters only through the alignment cosine, so a neighbour squarely upwind still contributes a positive sensitivity term before alignment reduces it (alignment can be 0, so final risk can be 0 — acceptable, but the seam is directional only inside the loop).
- `get_drift_risk` accepts caller-supplied `windMs`/`windDirectionDeg` as overrides (`registry/community.ts:1640-1645`); a caller can advertise a harmless wind to the agent while settlement uses seeded truth, creating perception/s settlement divergence.

## How to fix

Mark caller wind overrides as advisory-only in the result payload (or ignore them as the planting gate does), and add a per-neighbour breakdown of bearing, distance and alignment so the agent can plan around a specific neighbour.
