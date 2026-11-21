# Stage 7 - Standing

## Intended behavior

A clean, buffered, notified application should avoid drift complaints; a dirty or windy one should raise them and lower neighbour standing, which in turn prices local access and reputation. `lat.md/community-welfare#Community standing` defines the 0-100 standing, sensitivity, and complaint path; `lat.md/crops#Yield and harvest` links spray drift to crop outcomes.

## What works now (probe/code verified on seed 1)

- Drift complaints are simulated at spray settlement: `applySprayWorkOrderCore` calls `applySprayDriftComplaints` with the completed order, field, product, clock, and seed (`src/farmbench/engine/crop-operations.ts:718-725`). The helper walks sensitive neighbours (beekeeper, water body, sensitive crop, town), computes `driftDepositionFactor` from seeded field weather and bearing geometry (`:215-292`; factor defined at `src/farmbench/engine/weather.ts:801`), and rolls a seeded complaint.
- Complaints are real state changes: `recordNeighbourComplaint` docks the neighbour 12 standing and increments its `complaints` counter (`src/farmbench/engine/community.ts:195-209` via `adjustNeighbourStanding:169-193`), and a `SPRAY_DRIFT_COMPLAINT` notice is posted (`crop-interventions.ts:278-289`). Standing is bounded 0-100, banded, and published through `communityReport` (`community.ts:36-74, 140-167`).
- Drift-complaint exposure is measurable by the agent: `driftComplaintRisk` and `nearestSensitiveNeighbour` are published helpers (`community.ts:215-250`) and `get_community` exposes standing. The opening seed-1 farm has a beekeeper at 0.6 km and a sensitive orchard at 1.2 km (probe discovery), so the risk surface is real.
- `sprayGuardCoverFactor` halves the complaint odds when a same-day `spray_guard` assignment exists (`crop-interventions.ts:236-277`), so there is an available mitigation.

## What is broken or missing now

- **F-11 MEDIUM (NEW): hygiene has no standing effect.** Neither cleanout, residue, contamination, nor the pollinator notice enters `applySprayDriftComplaints`. Complaint probability depends only on wind, boom geometry, buffer, neighbour sensitivity/distance, and `sprayGuardCoverFactor` (`crop-interventions.ts:224-277`). A contaminated, unclean, unnotified spray has exactly the same complaint odds as a spotless one on the same day - the steward's cleanliness edge does not protect standing.
- The notice duty is cosmetic (stage 5): filing `POLL-...` does not reduce the beekeeper's complaint risk, even though `lat.md/community-welfare` frames beekeepers as sensitive neighbours.
- Complaints are seeded and may not occur on a given seed/day, so a seed-1 season can complete with zero spray complaints regardless of hygiene quality; standing then stays at its 50 default and scores no differently (probe P2/P3 produced no `SPRAY_DRIFT_COMPLAINT` notices across several sprays).
- Standing has no NAV or direct cash bucket: it shapes reputation/terms in principle (`communityStandingMultiplier`, `community.ts:71-74`) but no spray-hygiene audit path ties standing to profit.

## Exact fixes

1. Give clean equipment a standing credit: pass `contaminationFactor(state, fieldId)` and the machine's `lastCleanoutDay` into `applySprayDriftComplaints` and scale the complaint roll by `(1 - contamination)` (or halve it for a cleanout within N days), so hygiene visibly protects neighbours.
2. Honour the pollinator notice: in the beekeeper branch of `applySprayDriftComplaints` (`crop-interventions.ts:246-268`), skip or halve the complaint when a current-year `PollinatorNoticeRecord` exists for the field.
3. Publish a `spray_drift_risk` field in `get_field_status` or `get_observation` that combines `driftComplaintRisk`, forecast wind, and the planned buffer, so the agent can price standing before spraying rather than discovering complaints after settlement.
