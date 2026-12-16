# Stage 3 - Borrowing base

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `lender.ts#borrowingBaseFromState` (302), `#eligibleCollateralCents` (307), `#collateralAdvanceCents` (327), `ADVANCE_RATE_PCT`, `#lineLimitForReview`.

## What works

`borrowingBaseFromState = collateralAdvanceCents(eligibleCollateralFromState(state))`, i.e. the published advance rate (ADVANCE_RATE_PCT) applied to eligible collateral - receipted grain, identified livestock, prepaid inputs, insured growing crops and owned land equity. The operating-line limit is the lesser of the tier cap and this base, so a new receipt-backed pledge expands available credit, while an incomplete package or restricted standing tightens it. The value is recomputed from state each read, so a duplicated pledge marker is idempotent and a released or sold collateral id contributes nothing.

## What is broken

No arithmetic defect: the advance rate is applied once to the eligible set.

## Fix

None.
