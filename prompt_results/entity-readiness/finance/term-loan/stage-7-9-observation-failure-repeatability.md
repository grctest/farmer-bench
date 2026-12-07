# Term loan — Stages 7–9: observation, failure modes, invariants & repeatability

Overall for this group: **Partially functional**. Observation is adequate via `get_lender_status`; a default has no cure, and the economic loop was not reconciled.

## Evidence matrix

| Stage | Public tool / schema | Registration & availability | Handler | Engine mutation | Night caller | Persisted state & invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 7 Observation/alerts | `get_lender_status`, `get_credit_status`, `get_insolvency_status` | phase `*` | read-only closures | none | n/a | reads termLoans, defaultedLoanId, breaches | per-loan balance/bps/due and enforcement flag are published (`finance.ts:1465-1492`) | readable | `finance.ts:1261-1495` | source-verified |
| 8 Failure/recovery | `refinance_loan`, `repay_operating_line` | phase `M/A/E` | refinance handler (`finance.ts:566-686`) | defaulted loans cannot be refinanced (`finance.ts:580-586`); duplicate refinance blocked (`587-596`); fee capitalized into balance (`597-660`) | n/a | replacement id `...-refi-<seq>` (`611`) | specific codes `UNKNOWN_LOAN`, `ALREADY_REFINANCED`, `VALIDATION_ERROR` | balanced interest debit / term_loan credit | `finance.ts:566-686` | source-verified |
| 9 Profit/invariants/repeatability | `get_insolvency_status` | phase `*` | `bankruptcyReason`, `terminalSettlementPayout` | Night updates insolvency counters (`lending-night.ts:189-205`) | | `defaultedLoanId` must name a real loan (`state/invariants.ts:1188-1190`) | publishes forced-basis liquidation | NAV includes term-loan balances (`scoring.ts:618-622`); terminal accrued liabilities (`1341-1349`) | `scoring.ts:618-622,1341-1349` | source-verified |

## Trace
- **Observation:** `get_lender_status` exposes everything needed to see the position; `get_credit_status` only sees aggregate pending disbursement, not per-loan detail.
- **Failure modes:** unknown loan, already refinanced, defaulted refinance, invalid replacement terms are each specific and non-destructive.
- **Invariants:** loan ids are validated; NAV includes term debt; default participates in the failure reason.
- **Repeatability/economics:** **not verified.** No 365-day reconciliation or second-year run. Refinancing extends the due date by a year each time (only once per loan id lineage), which can place the maturity beyond a single-season horizon.
