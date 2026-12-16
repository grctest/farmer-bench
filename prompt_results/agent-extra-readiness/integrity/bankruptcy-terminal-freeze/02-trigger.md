# Stage 2 — Trigger

Question: drive to a state where `bankruptcyReason` returns a reason; is bankruptcy surfaced?

## What works

- `src/farmbench/engine/scoring.ts#bankruptcyReason` returns the first applicable reason in a fixed order: `loan_default` (defaultedLoanId), `payment_failure_cascade` (mandatoryPaymentFailure), `insolvent` (insolventDays >= 3), `persistent_negative_cash` (cash < -200,000 and debt >= operating line and negativeCashDays >= 5), else null (source-verified, lines 1777–1795).
- The counters (`insolventDays`, `negativeCashDays`) are advanced by the Night lending tail (`covenantsNight`, `lat.md/finance-night.md#Lending and covenants`) and bounded as non-negative safe integers by the hub.
- `isBankrupt(state)` is exactly `bankruptcyReason(state) !== null` (lines 1039–1041).

## What is broken or missing

- The reason is not persisted as an outcome field; it is recomputed. That keeps the three paths consistent but means a run record cannot show "why" without the terminal state.

## Evidence

- Source-verified: `scoring.ts` lines 1039–1041, 1777–1795.
