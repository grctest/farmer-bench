# Stage 5 — Solvency and NAV (emergency microloan)

Verdict: **Fully functional**. Evidence class: **source-verified** (no runtime probe).

## Evidence matrix

| Gate / claim | Source evidence | Result |
|---|---|---|
| Cash and debt reconcile with the ledger | `src/farmbench/engine/state/invariants.ts:1262-1270`: `accountBalanceCents(ledger,'term_loan')` must equal the sum of `finance.termLoans[].balanceCents`; `assertLedgerBalanced` guards state checks | Pass |
| Micro debt counted in NAV | `src/farmbench/engine/scoring.ts#computeNav:829-834`: `termLoanDebt` sums all term loans except land mortgages (micro id is not a mortgage), then `debt = finance.debtCents + termLoanDebt` | Pass |
| Charge and principal flow to NAV debt | `finance.ts#accrueEmergencyMicroInterest:601-607` capitalizes the charge into `balanceCents`; `repayTermLoan:930-937` debits `term_loan`/credits `cash` — both surfaces read by `computeNav` | Pass |
| Defaulted loan remains in state | `state/invariants.ts:1291-1298`: `defaultedLoanId` must name a loan still in `termLoans` | Pass |
| Default/rate consequences survive tick and year boundary | `finance.ts#serviceDueTermLoans:683-699` persists `defaultedLoanId` and `funds['term_loan_default_settled:<id>']`; `credit.ts#recordLoanDefaultConsequences:667-677` persists the rating event and lender reputation | Pass |
| Repaid id cannot be reused in a second season | `finance.ts#termLoanRepaidKey:832-834` marker written by `#repayTermLoan:917-923`; `requestEmergencyMicro:781-782` refuses it; id also carries `yearIndex` | Pass |
| Bankruptcy gate shares the reason authority | `lat.md/finance.md` and `scoring.ts#bankruptcyReason`; `get_insolvency_status` publishes the reason and forced-basis payout | Pass (in scope only as the default consequence) |
| Interest single-solvency-effect | Published annual equivalent exists in response/observation, but loan row reads `annualInterestBps: 0` | Caveat already recorded as EM-BPS in stage 3 (not re-ranked here) |

## Complete trace

| Stage element | Symbol / file | Effect | Class |
|---|---|---|---|
| Public tool | `get_nav_breakdown` / `get_credit_status` (`tools/registry/finance.ts`), `get_insolvency_status` | Read-only views | source-verified |
| Handler | `tools/registry/finance.ts#get_credit_status:1462-1475` publishes term-loan rows and lender standing | Read-only projection | source-verified |
| Engine mutation | `finance.ts#accrueEmergencyMicroInterest`, `#repayTermLoan`, `#serviceDueTermLoans` | Ledger-backed debt changes | source-verified |
| Night caller | `finance/lending-night.ts#interestAccrualNight:88-89` | Settles charge then due loan each night | source-verified |
| Observation | `credit.ts#emergencyMicroCreditObservation`, `observe.ts:4330,4401`, `scoring.ts#computeNav` | Balance, default receipt, NAV debt bucket | source-verified |
| Ledger effect | `cash` debit ↔ `term_loan` credit at draw; `interest` debit ↔ `term_loan` credit at charge; `term_loan` debit ↔ `cash` credit at repayment/settlement | All balanced; `term_loan` account equals loan balances | source-verified |
| Exact source symbol | `state/invariants.ts` (loan/ledger parity, defaulted-loan retention); `scoring.ts#computeNav`; `finance.ts#termLoanRepaidKey`, `#termLoanDefaultSettled`; `reputation.ts#recordDefaultReputation` | — | source-verified |

## Notes / caveats

- Scoring is intentionally lien-agnostic; an emergency micro draw has no pledged
  collateral path, so NAV treats its balance as ordinary term debt.
- The verification is static: no replay or dispatcher call was made, so this stage
  establishes consistency of the code paths, not that a particular run produced a
  given NAV.

## Resolved since prior audit

- No stage-5 finding from the prompt notes remains open; cap, once-per-period accrual,
  Night wiring, due-day servicing, remembered default and NAV debt bucket are confirmed
  present in current source.
