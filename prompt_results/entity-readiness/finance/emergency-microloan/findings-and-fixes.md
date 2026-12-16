# Findings and fixes — emergency microloan

Re-derived from commit `04d291f4c`.

## EM-D — Medium [source-verified] — the "flat" period charge compounds on unpaid charges

- Where: `src/farmbench/engine/finance.ts#accrueEmergencyMicroInterest` → `src/farmbench/engine/credit.ts#emergencyMicroLoanInterestCents(loan.balanceCents, 1)`.
- Why: the charge is applied to principal plus all earlier charges, so the effective cost exceeds the published 8% per 10-day period; the tool description calls it flat.
- Fix: charge `loan.principalCents` (fall back to the draw amount), or publish that the charge compounds and show both figures.
- Positive regression: two periods on a 100,000c principal each charge 8,000c.
- Negative regression: an unpaid charge never becomes the base of a further charge.

## EM-A — Low [source-verified] — the loan row reports `annualInterestBps: 0`

- Where: `src/farmbench/engine/finance.ts#requestEmergencyMicro` creates the `TermLoanState` with no annual bps; `get_credit_status.termLoans` prints it.
- Why: a reader can conclude the loan is interest-free even though the periodic charge is ~292%/year equivalent.
- Fix: stamp a display-only annual-equivalent bps (keep `accrueEmergencyMicroInterest` as the authority) or add a labelled `periodRatePct` row.
- Positive regression: the row shows the equivalent while the per-period charge is unchanged.
- Negative regression: the charge is still applied once per period.

## Resolved / not re-reported

- EM-01 distress gate and `NOT_ELIGIBLE`/`get_insolvency_status`.
- EM-02 published period rate/days/annual equivalent/per-period cents.
- EM-04 persisted sequence and no reuse of repaid ids.
- Cap, once-per-period accrual, Night wiring, due-day servicing, remembered default and NAV debt bucket are present.
