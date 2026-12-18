# Stage 6 — Reputation and standing (term loan)

Verdict: **Fully functional**. Claims are **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Counterparty key | `LENDER_REPUTATION_KEY = 'lender'` (`reputation.ts:74`) is the stable reader/writer for credit defaults; `COUNTERPARTY` map (`:16-40`) lists the shipped keys. | Pass |
| Reputation multipliers from state | `reputationPriceMultiplier` (`:103`), `reputationTermsMultiplier` (`:109`), `reputationServiceFeeMultiplier` (`:119`), all pure functions of a persisted score; `REPUTATION_TRUSTED_MIN_SCORE = 85` (`:90`) feeds `reputationBand`. | Pass |
| Terms re-priced from persisted standing | `lenderStandingTermFactor` (`credit.ts:902`) = `round((2 - reputationTermsMultiplier(score)) * 1000)/1000`; applied in `issueTermLoan` (`finance.ts:458-467`) and `interestAccrualNight` operating-line spread (`lending-night.ts:77-85`). Neutral score 50 → factor 1.0; lower standing raises the rate. | Pass |
| Default remembered | `recordLoanDefaultConsequences` (`credit.ts:667`) calls `applyCreditRatingEvent(state,'defaulted_loan')` (`:637`) and `recordDefaultReputation` (`reputation.ts:262`), which lowers the lender score by 25/30 and increments `defaults`. Called by `serviceDueTermLoans` (`finance.ts:683`) and covenant default (`lender.ts:1229`). | Pass |
| One default event per loan | `termLoanDefaultSettled` (`finance.ts:503`) checks `defaultedLoanId` and `term_loan_default_settled:<id>` funds marker, preventing repeated rating/reputation hits. | Pass |
| Score bounded / invariant | `getReputationScore` (`reputation.ts:150`) falls back to neutral 50; `assertCommunityState`/`assertStateInvariants` bounds reputation records. | Pass |
| No caller-supplied standing | `request_credit` ignores `rating`/rate keys (`finance-credit.ts:232-237`); `get_credit_status` echoes them unless `whatIf` (`finance.ts:1360-1378`). Status publishes `lenderStandingScore`/`lenderStandingFactor` (`:1470-1474`). | Pass |

## Complete trace

- **Public tool / action / schema**: `get_credit_status`, `get_lender_status`, `get_reputation`, `request_credit`, `repay_term_loan`, `refinance_loan`.
- **Registration and availability predicate**: reputation reads in observe/community groups; finance tools as in Stage 1; no conditional domain gate.
- **Handler / engine mutation**: `credit.ts#recordLoanDefaultConsequences` → `applyCreditRatingEvent` → `reputation.ts#recordDefaultReputation` → `adjustReputation`; `credit.ts#lenderStandingTermFactor` read at issuance and Night accrual.
- **Scheduler/Night caller**: `serviceDueTermLoans` (`finance.ts:683`) and `covenantsNight` → `checkLenderCovenants` (`lender.ts:1229`).
- **Persisted state and invariants**: `state.reputation.counterparties.lender`, `programsState.applications` `credit_rating:*`, `finance.defaultedLoanId`, funds default marker; `assertStateInvariants` community delegate.
- **Observation/alert**: `get_credit_status` standing fields (`finance.ts:1470`), `emergencyMicroCreditObservation.defaultReceipt` (`credit.ts:247-259`), `lenderObservation.enforcementActive` (`observe.ts:3995`).
- **Ledger/NAV settlement**: reputation is non-NAV (file header `reputation.ts:1-5`); it changes rates/access only.
- **Evidence class**: **source-verified**; no runtime probe.

No finding at this stage. TL-E (Stage 3) is a quote-transparency issue about the standing factor, not a failure of the standing authority itself.
