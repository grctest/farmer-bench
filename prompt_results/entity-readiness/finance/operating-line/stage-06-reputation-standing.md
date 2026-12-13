# Stage 6 - Reputation and standing

Verdict: **Pass** (source-verified). Lender standing is persisted reputation, prices the line spread, and default consequences are recorded once.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Counterparty registry | `src/farmbench/engine/reputation.ts#COUNTERPARTY` (no `lender` key by design); `#LENDER_REPUTATION_KEY = 'lender'` is created on first write | source-verified |
| Terms multiplier | `#reputationTermsMultiplier(score) = 0.9 + score/500`; neutral 50 = 1.0 | source-verified |
| Price/service multipliers | `#reputationPriceMultiplier`, `#reputationServiceFeeMultiplier` | source-verified |
| Standing prices the line | `src/farmbench/engine/credit.ts#lenderStandingTermFactor` `= 2 - termsMultiplier`, applied to the spread in `interestAccrualNight` | source-verified |
| Default is remembered once | `#recordLoanDefaultConsequences` -> `applyCreditRatingEvent(state,'defaulted_loan')` + `recordDefaultReputation`; `termLoanDefaultSettled` marker prevents repeat |
| Trusted band | `#REPUTATION_TRUSTED_MIN_SCORE = 85` | source-verified |

## Trace

Default at a due term loan (`src/farmbench/engine/finance.ts#serviceDueTermLoans`) -> `recordLoanDefaultConsequences` -> reputation and rating events -> `lenderStandingTermFactor` at the next Night -> line rate and credit decisions.

## Gaps

None. A caller cannot supply a score, band or multiplier.
