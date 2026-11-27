# Stage 4: drift terms

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Wind-scaled setback | spray_field + get_drift_risk | `driftSetbackDistanceM` (weather.ts:1373) | Callers in crop-interventions.ts and crop-operations.ts | Completion | drift exposure on spray effect | get_drift_risk (community.ts:1629) | priced complaint risk | weather.ts:1340,1373 | source-verified |
| Downwind deposition | n/a | `driftDepositionFactor` (weather.ts:1340) | Callers in crop-interventions/crop-operations | Completion | n/a | n/a | standing/complaint effect | weather.ts:1340 | source-verified |
| Ticket buffer reduces exposure | spray_field ticket | `bufferM` parsed into effect data | `applySprayTicketDriftTerm` within spray-ticket-terms.ts | Completion | effect data | n/a | drift factor 0.5 when complete | spray-ticket-terms.ts:167 | source-verified |
| Neighbour complaint routing | n/a | `recordNeighbourComplaint` (community.ts:516) | `applySprayDriftComplaints` (crop-interventions.ts:242) | `applyCommunityComplaintEvents` from lifecycle-night | standing/complaints | alerts | standing multiplier | community.ts:571,516 | source-verified |

## Complete source trace

`get_spray_stop_status` is a read of `weatherForSprayStop`/`sprayStopBreach`; `driftSetbackDistanceM` and `driftDepositionFactor` have live callers in both crop-interventions and crop-operations. A complete ticket earns the published 0.5 factor through `sprayTicketDriftMultiplier`, while a vague ticket earns 0.75 and a blank ticket no reduction. Complaints are recorded through the shared `recordNeighbourComplaint` and settled once by `applyCommunityComplaintEvents` from Night. The exposure math is state-derived; the fairness gap is T-04, where the stated buffer can disagree with the legal buffer.

## Stage findings

- T-04: ticket buffer and gate buffer can diverge.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
