# Stage 6 - Standing

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_reputation`, `get_community` reads |
| Reachable | Pass |
| Executed | Pass (source) - `customJobStanding` calls `recordCustomWorkSale` or `applyCustomWorkStandingHit` |
| Effective | Pass (source) - on-time completion improves standing, late/failed docks it |
| Observable/recoverable | Pass - reputation and community readouts |
| Settled/durable | Pass (source) - persisted counterparty and neighbour scores |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Standing moves on sale | `src/farmbench/engine/finance.ts#recordCustomWorkSale` | SV |
| Late/failed work docks standing | `src/farmbench/engine/finance.ts#applyCustomWorkStandingHit` | SV |
| Reputation prices custom-work terms | `src/farmbench/engine/reputation.ts#reputationPriceMultiplier`, `#reputationTermsMultiplier` | SV |
| Neighbour standing is clamped 0..100 | `src/farmbench/engine/community.ts#adjustNeighbourStanding`, `#COMMUNITY_MIN_STANDING`/`#COMMUNITY_MAX_STANDING` | SV |
| Standing hit uses caller lateness | `customJobStanding` (`hit = max(1, round(daysLate + (completed ? 0 : 2)))`) | SV |

## Trace

- Tools: `accept_custom_job` mutates; reads via `get_reputation`/`get_community`.
- Availability: n/a.
- Handler mutation: `recordCustomWorkSale`/`applyCustomWorkStandingHit`.
- Scheduler/Night: none.
- Persisted state: counterparty reputation map and neighbour standing.
- Observation: standing band and value.
- Ledger/NAV: standing is non-cash (terms only).
- Rejection/recovery: standing is clamped, cannot go negative.

## Notes

The direction of the standing effect is correct; its magnitude is caller-authored through `daysLate`.
