# Stage 7 - Standing

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - community and compliance records |
| Reachable | Pass |
| Executed | Pass (source) - drift complaints and inspections fire |
| Effective | Pass (source) - standing and fines |
| Observable/recoverable | Pass - notices name mitigation |
| Settled/durable | Pass (source) - complaint ids stable |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Drift complaint risk by sensitivity/distance | `src/farmbench/engine/community.ts#driftComplaintRisk` | SV |
| Complaint docks standing | `#recordNeighbourComplaint`, `#adjustNeighbourStanding` | SV |
| Drift exposure magnitude comes from the spray | `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`, `#sprayComplaintMagnitude` | SV |
| Inspection lottery runs at Night | `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight` | SV |
| Deposition factor is weather-owned | `src/farmbench/engine/weather.ts#driftDepositionFactor` | SV |

## Trace

- Tool: spray completion + Night compliance.
- Availability: spray performed.
- Handler mutation: standing, violations.
- Night: inspection lottery.
- Persisted state: community standing, violations.
- Observation: notices.
- Ledger/NAV: fines reduce cash/NAV.
- Rejection/recovery: mitigation changes next outcome.

## Notes

Complaint ids are keyed by order and neighbour, so a replay cannot double-file.
