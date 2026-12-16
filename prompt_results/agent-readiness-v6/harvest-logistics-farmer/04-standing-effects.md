# Stage 4 - Standing effects

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_reputation`, `get_community` reads |
| Reachable | Pass |
| Executed | Pass (source) - contractor hire/cancel move standing |
| Effective | Pass (source) - standing prices future capacity |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Standing adjusts through one helper | `src/farmbench/engine/reputation.ts#adjustReputation` | SV |
| Capacity is reputation-scaled but capped by physical pool | `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct` | SV |
| Late cancellation forfeits 25% | `#CONTRACTOR_CANCELLATION_PCT`, `#cancellationPenaltyFromCostCents` | SV |
| Custom-crew booking posts no standing effect | `src/farmbench/engine/harvest-logistics.ts#bookCustomCrew` (no reputation call) | SV |

## Trace

- Tools: `hire_contractor`, `cancel_contractor_booking`; reads.
- Availability: capacity, cash.
- Handler mutation: reputation/standing.
- Night: settlement.
- Persisted state: counterparty scores.
- Observation: standing band.
- Ledger/NAV: standing is terms only.
- Rejection/recovery: unavailable capacity names next week.

## Notes

The `manage_harvest` crew path is purely financial; only `hire_contractor`/cancel touch standing.
