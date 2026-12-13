# Stage 6 - Reputation and standing

Verdict: **Pass** (source-verified). Insurance pricing and standing use persisted reputation/multipliers; no caller can supply a score or multiplier.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Counterparty registry | `src/farmbench/engine/reputation.ts#COUNTERPARTY` (elevator, processor, landlord, regulator, ...) | source-verified |
| Multipliers | `#reputationPriceMultiplier`, `#reputationTermsMultiplier`, `#reputationServiceFeeMultiplier` | source-verified |
| Default remembered | `#recordDefaultReputation`; insurance fraud posts a fine and denial notice rather than a reputation call | source-verified |
| Caller cannot set standing | no score/band argument in the insurance tools | source-verified |

## Trace

Filing/fraud outcomes -> fine and notice -> persisted state -> next status read. Premium uses catalog rates, not a caller rate.

## Gaps

None at this stage. The fraud path's consequence is a cash/payable fine plus denial, which is priced and observable.
