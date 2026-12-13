# Stage 6 - Reputation and standing

Verdict: **Pass** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Counterparty registry | `src/farmbench/engine/reputation.ts#COUNTERPARTY.processor` is the option counterparty | source-verified |
| Price multiplier | `#reputationPriceMultiplier`; option premium uses `src/farmbench/engine/options.ts#standingPriceFactor` from the persisted processor score | source-verified |
| Terms/service multipliers | `#reputationTermsMultiplier`, `#reputationServiceFeeMultiplier` (shared finance terms) | source-verified |
| Default remembered | `#recordDefaultReputation` (lender key); options bad standing only widens premium | source-verified |
| Caller cannot set standing | no score argument; `standingScore` is read from state in `open_option` | source-verified |

## Trace

Persisted reputation -> `standingPriceFactor` -> premium at open. Neutral 50 is exactly 1.0.

## Gaps

None.
