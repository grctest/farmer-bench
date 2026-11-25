# Stage 5 — Neighbour exposure

See [README.md](README.md). This stage asks whether downwind distance and direction drive a neighbour exposure and complaint risk signal. **This stage works.**

## What works

- `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` (`:216-305`) converts completed-spray weather into neighbour complaints: wind-scaled setback (`:239-245`), real neighbour distance/bearing geometry (`:266-272`), continuous `driftDepositionFactor` (`:272-279`), a seeded exposure roll gated by `factor * 1.5 * driftCover` (`:281-289`), `recordNeighbourComplaint` docking standing and incrementing complaints (`:293`), a deduplicated `SPRAY_DRIFT_COMPLAINT` notice (`:291-302`), and a `sprayGuardCoverFactor` mitigation (`:249-253`).
- It is live from `crop-operations.ts:780` and `spray-ticket-terms.ts:303`; [[lat.md/weather#Field weather]] and [[lat.md/community-welfare#Community standing]] describe this path.
- `get_community` exposes neighbour distance/bearing/sensitivity (`community.ts#communityReport:197-213`), and `get_drift_risk` returns a continuous `driftComplaintRisk` — a seed-1 probe returned `0.214` for a beekeeper at 1 km with wind 6 m/s.
- Only sensitive/beekeeper/water-body/town neighbours are considered (`:258-265`), so the signal is targeted.

## What is broken / missing for an agent

1. Bearings are cardinal-only (`BEARING_DEG[neighbour.bearing]`, `:267`), not degrees; fine-grained direction is lost.
2. `get_drift_risk` defaults its wind direction to a literal 225° (`registry/community.ts:749`) rather than the actual seeded weather, so the published risk can disagree with settlement.
3. The engine's complaint roll uses `driftDepositionFactor` directly, not `community.ts#driftComplaintRisk`, so the agent-facing "risk" and the realized complaint probability are different functions.

## How to fix

- Use degree bearings and the real seeded wind direction in both `get_drift_risk` and the settlement path; make `driftComplaintRisk` the single kernel both call (or delete it and document `driftDepositionFactor` as authoritative).
- Add a seeded test that complaint frequency rises with wind speed and falls with cross-wind distance.
