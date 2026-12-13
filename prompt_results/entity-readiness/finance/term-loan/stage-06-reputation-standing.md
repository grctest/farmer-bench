# Stage 6 - Reputation and standing

Verdict: **Pass** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Counterparty registry | `src/farmbench/engine/reputation.ts#COUNTERPARTY`; `#LENDER_REPUTATION_KEY = 'lender'` created on first write | source-verified |
| Terms/price/service multipliers | `#reputationTermsMultiplier`, `#reputationPriceMultiplier`, `#reputationServiceFeeMultiplier` | source-verified |
| Standing prices the loan rate | `src/farmbench/engine/credit.ts#lenderStandingTermFactor` applied in `src/farmbench/engine/finance.ts#issueTermLoan` and nightly interest | source-verified |
| Default remembered | `#recordLoanDefaultConsequences` -> `#applyCreditRatingEvent('defaulted_loan')` + `#recordDefaultReputation`, once per loan | source-verified |
| Caller cannot supply standing | no score/band/multiplier argument in the credit tools | source-verified |

## Trace

Default -> reputation/rating events -> `lenderStandingTermFactor` -> next issuance/interest. Refinance keeps the source rate plus the published step-up.

## Gaps

None.
