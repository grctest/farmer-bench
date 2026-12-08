# Stages 4-6: spatial/setback interaction, reputation consequences, observation

## Evidence matrix

| Stage | Tool | Handler | Uses distance/bearing/sensitive | Mutation | Observation | Source | Evidence |
|---|---|---|---|---|---|---|---|
| 4 Spatial | `spray_field` -> `applySprayDriftComplaints`; `get_drift_risk` | `crop-interventions.ts`; `community.ts` | yes: `distanceKm`, `bearing`, `sensitiveCrop`, geometry | neighbour standing debit + notice | `SPRAY_DRIFT_COMPLAINT`; risk/decision | `community.ts:652-699,743-781,827-896`; `crop-interventions.ts:350-435` | source-verified |
| 5 Reputation | `file_complaint`/trade (drift corrected) | `recordCommunityReputation`; `adjustNeighbourStanding` | n/a | tool paths write `neighbour:<id>` and neighbour standing; drift/Night write only the row (NEW-01) | `get_reputation` neighbor branch | `reputation.ts:420-427`; `community.ts:625-642`; `registry/community.ts:157-169` | source-verified (enhancement pass correction) |
| 6 Observation | `get_community`, `get_drift_risk` | `communityReport`; `driftComplaintRisk` | reports band/distance/bearing/sensitive | none | next enabling tool `spray_field` | `community.ts:475-567`; `registry/community.ts:1821-1873` | source-verified |

## Trace

- Drift exposure is real: `neighbourIsDriftExposed` accepts a nearby (`<=1.5 km` for farms)
  neighbour that is a sensitive crop, beekeeper, water body or town (`community.ts:652-699`).
  Orchard at 1.2 km with `sensitive_crop: true` qualifies.
- On a completed spray, `applySprayDriftComplaints` computes field/target geometry from the
  neighbour's distance and bearing, draws seeded drift, then files a bounded complaint through
  `recordDriftComplaint` (`crop-interventions.ts:376-435`). The complaint persists a standing debit
  and a notice, and the terms multiplier is read from the post-complaint standing
  (`community.ts:861-896`).
- Reputation: `mirrorNeighbourStanding` writes both `neighbours[].standing` and
  `reputation.counterparties['neighbour:<id>']` in one transition (`registry/community.ts:157-169`)
  - but only on tool paths. The spray-drift complaint above goes through
  `recordDriftComplaintAtMagnitude`, which calls `recordNeighbourComplaint` only
  (`community.ts:861-896`, `:625-642`), so the graph is not updated there (enhancement pass
  correction; see NEW-01).
- Observation: `get_community` discloses the band, distance, bearing and `sensitiveCrop`; a hidden
  change would be friction, but the change is visible on the next read.
