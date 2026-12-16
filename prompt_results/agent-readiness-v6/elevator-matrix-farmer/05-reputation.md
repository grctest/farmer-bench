# Stage 5 - Reputation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_market_standing`, `get_reputation` reads |
| Reachable | Pass |
| Executed | Pass (source) - sale and default paths record reputation |
| Effective | Pass (source) - reputation feeds price and terms multipliers |
| Observable/recoverable | Pass - standing band |
| Settled/durable | Pass (source) |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Sale records reputation | `src/farmbench/engine/reputation.ts#recordSaleReputation` | SV |
| Standing key binds named elevator staff to the elevator counterparty | `src/farmbench/engine/buyer-standing.ts#buyerStandingKey`, `#resolveBuyerStandingKey` | SV |
| Standing scales price/terms | `src/farmbench/engine/reputation.ts#reputationPriceMultiplier`, `#reputationTermsMultiplier` | SV |
| Delivery misses cost 8 c/bu of liability | `src/farmbench/engine/market-system.ts#DELIVERY_MISS_PENALTY_CENTS_PER_BU` | SV |
| Regulator compliance folds in at 0.25 weight | `src/farmbench/engine/buyer-standing.ts#REGULATOR_COMPLIANCE_WEIGHT`, `#regulatorComplianceFactor` | SV |

## Trace

- Tool: reads; mutation via settlement/misses.
- Availability: n/a.
- Handler mutation: counterparty score.
- Night: delivery misses.
- Persisted state: reputation map.
- Observation: standing.
- Ledger/NAV: penalties posted separately.
- Rejection/recovery: blacklisted buyer refused with `BUYER_SUSPENDED` and `appeal_contract_default`.

## Notes

A missed window changes later terms, not only the notice.
