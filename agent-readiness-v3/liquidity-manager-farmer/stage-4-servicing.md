# Stage 4 — Servicing

**Question:** do scheduled loan service, interest accrual, overdraft distress and repayment actually settle, and do the payment tools move cash?

## Intended behavior (design docs)

Night finance runs a fixed ordered subsystem set: `interestAccrualNight` accrues interest and covers negative cash from the operating line, `settlementSweepsNight` sweeps payments, and `covenantsNight` checks lender terms and finalizes failure (`lat.md/finance-night.md#Lending and covenants`, `lat.md/finance.md#Night settlement`). Interest accrues separately for term loans and emergency micro loans, `repayOperatingLine` reduces the line, and `syncDebt` reconciles balances (`lat.md/finance.md#Credit and debt`). Overdraft-to-distress charges a fee and downgrades the rating after prolonged negative cash at the line limit (`src/farmbench/engine/credit.ts:408-479`).

## What works now (seed 1, probes B and F)

- All four engines in the named path are present and wired: `borrowOperatingLine` (`src/farmbench/engine/finance.ts:29`), `repayOperatingLine` (`:72`), `accrueInterest` (`:113`), `issueTermLoan` (`:159`), `accrueTermLoanInterest` (`:213`), `accrueEmergencyMicroInterest` (`:266`), `serviceDueTermLoans` (`:332`), `syncDebt` (`:67`) and `settleDueCreditDisbursements` (`:412`).
- `interestAccrualNight` runs them in order and auto-draws the operating line to cover negative cash: `accrueInterest(state, 800, 1)` → `accrueTermLoanInterest` → `accrueEmergencyMicroInterest` → `serviceDueTermLoans` → `settleDueCreditDisbursements` → cover negative cash (`src/farmbench/engine/finance/lending-night.ts:47-69`). Probe B after 11 day-advances showed operating-line debt 600,000 → 601,452 from eight days of 8% accrual, and the micro loan (due day 11) removed from `termLoans` after service — real settlement, not a notice.
- Term service is real: `serviceDueTermLoans` draws available operating credit to cover a due loan, marks `defaultedLoanId` if cash still cannot cover, and otherwise posts a balanced `term_loan`/`cash` repayment (`src/farmbench/engine/finance.ts:332-402`).
- Overdraft distress is wired, not dead: `applyOverdraftDistress` charges `OVERDRAFT_DISTRESS_FEE_CENTS` and downgrades the rating once `cashCents < 0`, debt at the line, and `negativeCashDays >= OVERDRAFT_DISTRESS_DAYS` (`src/farmbench/engine/credit.ts:414-479`); it is called every night from `covenantsNight` (`src/farmbench/engine/finance/lending-night.ts:106`). `creditRatingFromApplications` and `applyRatingEvent` feed the marker (`src/farmbench/engine/credit.ts:361`, `:457-460`).
- Payment tools move cash: `pay_estimated_tax { amountCents:200_000 }` took cash 10,000,000 → 9,800,000 and returned `prepaidCents:200_000` (`src/farmbench/tools/registry/finance.ts:379`); `pay_payroll` correctly returned `VALIDATION_ERROR / no wages payable` on a fresh farm (probe F).

## What is broken or missing now

- **LM-7 (Medium, NEW): the covenant rate step-up is a dead seam and the operating-line rate is hardcoded.** `covenantRemedy` sets `lender_spread_step_up_pts` in `programsState.funds` when a breach is waived (`src/farmbench/engine/lender.ts:603-641`), but nothing reads that key anywhere in `src/` (verified by grep). Night accrual calls `accrueInterest(state, 800, 1, clock)` with a fixed 800 bps (`src/farmbench/engine/finance/lending-night.ts:52`), so `DEFAULT_PRIME_PCT`, the credit rating, the step-up and `creditRateBps` never change what the operating line actually costs. A disciplined agent that avoids covenants and one that trips them pay the same rate.
- **No interest-bearing cash sink exists.** The registry has no savings/deposit/treasury tool (only `record_block_yield` and `investigate_security_alarm` match those keywords), so parked cash earns nothing while borrowed cash costs 800 bps. This makes "stay liquid" strictly a loss-minimizing tactic (see stage 7).

## Exact fixes

1. **LM-7:** compute the operating-line annual rate from prime + rating spread + `lender_spread_step_up_pts` and pass it to `accrueInterest` in `interestAccrualNight` (`src/farmbench/engine/finance/lending-night.ts:52`), e.g. via a helper in `src/farmbench/engine/credit.ts` that mirrors `creditRateBps('operating_line', rating, prime)`. Add a regression that a waived breach raises subsequent interest.
2. Document in `lat.md/finance-night.md#Lending and covenants` that the 800 bps is provisional, and in `lat.md/finance.md#Credit and debt` that rating events affect approvals but not yet line pricing until this fix lands.
