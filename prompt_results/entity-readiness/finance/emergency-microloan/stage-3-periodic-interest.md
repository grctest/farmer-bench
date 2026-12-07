# Stage 3 — Periodic interest

**Stage verdict: partially functional.**

Interest is charged once per 10-day period (not per Night) at a fixed engine rate, but it is charged on the **growing balance**, so it compounds instead of remaining a flat period charge on principal.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | No public accrual tool; Night-internal. |
| Reachable | `interestAccrualNight` runs every Night and calls `accrueEmergencyMicroInterest` (`lending-night.ts:99-102`). |
| Executed | `accrueEmergencyMicroInterest` (`engine/finance.ts:530-593`). |
| Effective | Charges when `absoluteDay >= microInterestChargedThroughDay + 10` (`finance.ts:548-555`); interest = `round(balanceCents * 0.08 * 1)` (`finance.ts:556`, `credit.ts:361-371`); `microInterestChargedThroughDay` is stamped to the current day (`finance.ts:558-561`). Rate `0.08` (`credit.ts:132`), period `10` (`credit.ts:135`). |
| Observable | Interest posts to `interest` (debit) and `term_loan` (credit) (`finance.ts:572-589`); loan balance grows and `get_lender_status` shows it (`registry/finance.ts:1465-1471`). |
| Settled | One balanced posting per charged period, capitalized into the term loan. |
| Repeatable | Period guard prevents same-period double charge, including across Night retries. |

## Trace

- Night caller: `lending-night.ts:101`.
- Engine mutation: `balanceCents += interest`, `microInterestChargedThroughDay = absoluteDay` (`finance.ts:556-560`).
- Persisted state: `TermLoanState.microInterestChargedThroughDay` (`state/finance-state.ts:37`).
- Ledger: `interest` debit / `term_loan` credit (`finance.ts:577-586`).

## Assessment

The "once per period, not per tick, not caller rate" gates pass. The flat-rate gate fails economically: `emergencyMicroLoanInterestCents(principal, periods)` is written as simple interest (`credit.ts:371`), but the live caller passes the already-capitalized balance, so each period charges 8% of principal plus prior interest. Finding EM-02 (High).
