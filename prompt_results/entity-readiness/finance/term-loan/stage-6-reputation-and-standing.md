# Stage 6 — Reputation and standing (term loan)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Standing key | `src/farmbench/engine/reputation.ts#LENDER_REPUTATION_KEY` | Pass |
| Terms multiplier | `#reputationTermsMultiplier` neutral at 50; `src/farmbench/engine/credit.ts#lenderStandingTermFactor` applied in `issueTermLoan` and `interestAccrualNight` | Pass |
| Default remembered | `#recordLoanDefaultConsequences` → `#applyCreditRatingEvent('defaulted_loan')` + `#recordDefaultReputation` (−25/−30) persisted on the lender record | Pass |
| Caller cannot set standing | No tool argument; only read-only `lenderStandingScore`/`lenderStandingFactor` | Pass |

Trace: `recordLoanDefaultConsequences` called by `serviceDueTermLoans` and `checkLenderCovenants`.

Finding **TERM-B** (High, shared with operating line OL-C): the `new_debt_without_consent` marker is permanent, so one unconsented operating-line draw used to service term debt re-breaches `no_new_debt` in every later year. Fix: year-scope or clear on payoff/consent. Positive regression: after line payoff the next year is clean. Negative: an outstanding unconsented draw still breaches.
