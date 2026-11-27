# Stage 6 — Consequence

**Verdict: Functional.** A realized drift complaint mutates community standing and feeds trade terms; it is not notice-only.

## Design intent

`lat.md/community-welfare#Community standing` says `recordNeighbourComplaint` docks standing and `communityStandingMultiplier`/`communityTermsMultiplier` price it.

## Traced caller chain

`applySprayDriftComplaints` roll passes → `recordNeighbourComplaint(next, neighbour.id, completedClock)` (`crop-interventions.ts:327`) → `community.ts#recordNeighbourComplaint` (standing −12 by default) → `communityStandingMultiplier` / `communityTermsMultiplier` → sale/terms paths.

## What works (source-verified)

- Complaints are keyed by a deterministic notice id (`NOTICE-SPRAY-DRIFT-<order>-<neighbour>`), so replay cannot double-file (`crop-interventions.ts:325-337`).
- Standing is clamped 0–100 starting at 50 and banded; the multiplier is `0.95 + standing/1000` (0.95–1.05) and terms move 0.001 per point from the 50 baseline (`community.ts#communityStandingMultiplier`, `#communityTermsMultiplier`, `lat.md/community-welfare`).
- A same-day `spray_guard` halves the odds (`crop-interventions.ts:273-279`), giving the agent a priced mitigation.

## What is broken / missing for an AI agent (source-verified)

- The consequence is small relative to a spray: a −12 standing move yields at most a 0.012 multiplier change, so a single drift complaint barely moves cash; an agent can rationally ignore drift under the default policy.
- No standalone `get_drift_history`/complaint forecast beyond `get_drift_risk`; the agent cannot see whether earlier complaints have already depressed standing through observation (community standing is not a `FieldObservation` field).
- `[runtime-probed]` The complaint path is reachable (max wind 11.9 m/s > 5 m/s threshold, deposition up to 0.6), so the small consequence is a calibration issue, not a reachability one.

## How to fix

Publish `communityStanding` and a `driftComplaintCount` in observation, and calibrate the standing/terms penalty (or add a direct fine) so a downwind hit is a material NAV event; add a paired complaint-vs-clean counterfactual.
