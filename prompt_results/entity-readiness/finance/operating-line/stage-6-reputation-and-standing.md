# Stage 6 — Reputation and standing (operating line)

Verdict: **Fully functional**. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Standing key | `src/farmbench/engine/reputation.ts#LENDER_REPUTATION_KEY = 'lender'` (the `COUNTERPARTY` map has no lender member; the lender uses its own key) | Pass |
| Terms multiplier | `#reputationTermsMultiplier(score)` = `round((0.9 + score/500) * 1000)/1000`, neutral 50 → exactly 1.0 | Pass |
| Applied to line pricing | `src/farmbench/engine/credit.ts#lenderStandingTermFactor` = `round((2 − termsMultiplier) * 1000)/1000`, consumed by `interestAccrualNight` | Pass |
| Applied to term pricing | Same factor applied to `TermLoanState.annualInterestBps` in `src/farmbench/engine/finance.ts#issueTermLoan` | Pass |
| Persistent default memory | `#recordLoanDefaultConsequences` → `#applyCreditRatingEvent('defaulted_loan')` + `#recordDefaultReputation`, which persists score/defaults/lastUpdate on the counterparty record | Pass |
| Caller cannot set standing | No tool argument feeds the score; `get_credit_status` reports `lenderStandingScore`/`lenderStandingFactor` read-only | Pass |

## Trace

- Symbols: `reputationTermsMultiplier`, `reputationPriceMultiplier`, `reputationServiceFeeMultiplier`, `REPUTATION_TRUSTED_MIN_SCORE` (85), `recordDefaultReputation`, `recordLoanDefaultConsequences`.
- Night caller: `interestAccrualNight`; covenant default: `checkLenderCovenants`.
- Observation: `lenderStandingScore`, `lenderStandingFactor`, `lenderStandingBand` in the credit/lender readouts.

## Findings

None at this stage. The factor scales only the spread component on the line, not prime; that is a documented formula choice, not a defect.
