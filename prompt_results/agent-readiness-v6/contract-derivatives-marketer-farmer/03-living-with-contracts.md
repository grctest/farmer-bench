# Stage 3 - Living with contracts

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure` registered |
| Reachable | Pass - dispatcher phase rules still apply |
| Executed | Pass (source) |
| Effective | Pass (source) - out-of-band fee overrides ignored; shortfall buyback posts |
| Observable/recoverable | Pass - status and notices |
| Settled/durable | Pass (source) - once |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Roll fee default is published | `src/farmbench/engine/marketing-contracts.ts#DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` | SV |
| Roll outcome ignores out-of-band overrides | `#contractRollOutcome` | SV |
| Cancel outcome ignores overrides | `#contractCancelOutcome` | SV |
| Shortfall penalty is per unit | `#FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` | SV |
| Minimum-price fee is capped | `#MIN_PRICE_FEE_BPS` | SV |
| Pledged lots count toward shortfall and stay unsold | `src/farmbench/engine/lender.ts#lienSaleGuard` | SV |

## Trace

- Tools: roll/cancel/force majeure.
- Availability: open contract.
- Handler mutation: contract terms/status, ledger.
- Night: settlement.
- Persisted state: status rules.
- Observation: notices.
- Ledger/NAV: fee/buyback once.
- Rejection/recovery: already delivered/cancelled.

## Notes

Scale shrink counts against revenue, not shortfall.
