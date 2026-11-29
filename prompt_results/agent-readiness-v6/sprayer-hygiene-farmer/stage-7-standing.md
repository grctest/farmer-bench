# Stage 7 — Standing

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `community.ts#get_reputation`; Night inspection system | one entry | source-verified |
| Reachable | `weather.ts#driftDepositionFactor` current owner | state-derived | source-verified |
| Executed | `crop-interventions.ts#applySprayDriftComplaints`; `community.ts#recordNeighbourComplaint/#adjustNeighbourStanding`; `finance/compliance-night.ts#inspectionLotteryNight` | live | source-verified |
| Effective | complaints/violations -> fines/standing once | source-verified |
| Observable | standing + notices | source-verified |
| Settled | fine ledger once | source-verified |
| Repeatable | mitigation changes future drift/standing | source-verified |

## Complete trace

Drift deposition, neighbour complaints, standing adjustments and the Night inspection lottery are wired; rejection is non-destructive and complaints are not duplicated. No source-verified finding.
