# Stage 3 — Pricing and settlement math

## Scope

Verify that the instrument is priced and settled from persisted state with integer cents,
bounded inputs and the published constants, not from a caller label: principal, rate and
repayment are computed from persisted state with `creditDecision`.

## Pricing chain

| Step | Symbol | Behaviour |
|---|---|---|
| Underwrite | `src/farmbench/engine/credit.ts#creditDecision` | product eligibility only; never prices a rate (documented); throws `FarmBenchValidationError` for unknown product, `RangeError` for non-finite/negative amounts |
| Base rate | `#creditRatePct` / `#creditRateBps` | `EMERGENCY_MICRO` 8%×36.5, FSA direct 5.375%, FSA ownership 6.25%, else `DEFAULT_PRIME_PCT + RATING_SPREAD_PCT[rating]` |
| Guarantee | `src/farmbench/engine/lender.ts#guaranteePricingCents` | 150 bps fee on guaranteed share; effective rate reduced by `200 bps × guaranteePct` |
| Standing | `src/farmbench/engine/credit.ts#lenderStandingTermFactor` → `reputationTermsMultiplier(score)` | factor `2 − termsMultiplier`, 0.9..1.1 around neutral 50 |
| Issue | `src/farmbench/engine/finance.ts#issueTermLoan` | validates id/balance/bps/dates, deduplicates id, applies `lenderStandingTermFactor` to the rate, posts debit `cash` / credit `term_loan` |
| Accrual | `#accrueTermLoanInterest` | per loan `round(balanceCents × annualInterestBps / (10 000 × 365))`, capitalised into `balanceCents`, posted debit `interest` / credit `term_loan` |
| Maturity | `#serviceDueTermLoans` | on `dueYearIndex`/`dueDay` draws the operating line for any shortfall, else pays `loan.balanceCents` and removes the loan |
| Refinance | `refinance_loan` handler | fee `max(1, round(balance × 0.01))` capitalised, rate `+100 bps`, `dueYearIndex + 1`, ledger debit `interest` / credit `term_loan` |

## Bounds and state-derivation

- Caller-supplied `rateBps`, `baseRateBps`, `primePct`, `tenorDays`, `termDays`,
  `lagDays`, `processingLagDays` are on `CREDIT_RATE_TENOR_ARG_KEYS` and only echoed in
  `ignoredArgs` — never read.
- All money arithmetic is integer cents: `Math.round` on the per-night accrual and
  `Number.isSafeInteger` validation in `issueTermLoan` and `repayTermLoan`.
- The approved amount is `min(requested, productCap) − downPayment`, so the principal is
  the approved amount net of borrower equity; the borrower never receives more cash than
  the capped request.
- Accrual is reclaimed by the same account the principal was credited to, so
  `accountBalanceCents('term_loan')` always equals the sum of `termLoans[].balanceCents`
  (`assertStateInvariants`).
- `refinance_loan` posts no cash, so it cannot mint and cannot go negative.

## Worked source arithmetic (rating B, neutral standing)

`equipment_term`, prime 8%, rating spread 4.0% → 1,200 bps; approval `min(amount, 100,000,000¢)`,
20% down payment.

- request 100,000,000¢: down payment 20,000,000¢ (cash → `equipment`), approved
  80,000,000¢.
- one Night: `round(80,000,000 × 1200 / 3,650,000) = 26,301¢` capitalised.
- one 365-day year: ≈ 9,599,865¢ interest (`≈ 12%` of principal) added to `balanceCents`.
- maturity is `dueDay + 1825` days, so no repayment falls inside a 365-day season.
- Repayments before maturity: `repay_term_loan` pays accrued charge first then
  principal **only if** `principalCents` is stored; `settleDueCreditDisbursements` does
  not store it, so `principalCents` is undefined and the whole payment is reported as
  principal (`TL-15`).

## Complete trace

| Element | Detail |
|---|---|
| Public tools | `request_credit` (prices and schedules), `issueTermLoan` (Night), `accrueTermLoanInterest` (Night), `serviceDueTermLoans` (Night), `repay_term_loan`, `refinance_loan` |
| Engine mutation | `applyEffects` → `postLedgerEntry` |
| Scheduler / Night | `interestAccrualNight`: `accrueInterest` → `accrueTermLoanInterest` → `accrueEmergencyMicroInterest` → `serviceDueTermLoans` → `settleDueCreditDisbursements` |
| Persisted state | `finance.termLoans`, `finance.cashCents`, `ledger`, `programsState.funds` |
| Observation | `get_credit_status.termLoans` (id, balance, bps, due date), `get_lender_status`, 14-day obligation wall |
| Ledger / NAV | `term_loan` credit / debit; `computeNav` counts term debt; invariant reconciles ledger and list |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | tools registered once; `repay_term_loan`/`refinance_loan` args present in schema |
| Reachable | pass | rate and caps computed without hidden state; reachable from any phase |
| Executed | pass (source) | real handler and engine mutation; no wrapper shadows it |
| Effective | partial | integer-cent, bounded, state-derived; **but** `equipmentTerm` calibrated band is unused (`TL-17`), there is no amortising schedule (`TL-07`) and `principalCents` is not stored (`TL-15`) |
| Observable | partial | balances and rates visible in status tools; quote rate differs from charged rate (`TL-11`) |
| Settled / durable | pass | balanced ledger, invariant, NAV; terminal payout double-counts a year of interest (`TL-13`) |
| Repeatable | pass | pure functions over persisted state; deterministic |

## Findings

- **TL-07 (High)** — capitalised interest bullet, no amortising instalments.
- **TL-15 (Low)** — `principalCents` not persisted for credit-product loans; the
  interest/principal split in `repayTermLoan` is therefore always `0` interest on the
  first repayments.
- **TL-17 (Low)** — `CALIBRATED_LENDERS.equipmentTerm` (`6.75–7.75%`) is never read;
  rating-B `equipment_term` charges `12%`.

## What this stage cannot claim

The arithmetic above is derived from the source constants and formulas; no dispatcher
call or 365-day run verified that the posted entries appear at runtime.
