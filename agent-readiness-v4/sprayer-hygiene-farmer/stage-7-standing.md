# Stage 7 — Standing

Clean versus dirty applications should change drift complaints and neighbour standing.

## Intended behavior

`lat.md/community-welfare#Community standing` describes drift-complaint risk and neighbour-standing adjustments from spray applications.

## What works now (source-verified)

- `driftComplaintRisk`, `recordNeighbourComplaint` and `adjustNeighbourStanding` (`src/farmbench/engine/community.ts`) and `applySprayDriftComplaints` (`src/farmbench/engine/crop-interventions.ts`) are real state mutations (v3 verified).

## What is broken or missing now

- **F-11 (Medium, still-open):** complaint odds still derive from weather/setup only; no cleanliness or filed-pollinator-notice input, so a spotless hygiene program earns no standing credit.

## Exact fixes

1. Scale `driftComplaintRisk` by machine cleanliness and credit a filed pollinator notice on the beekeeper branch.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
