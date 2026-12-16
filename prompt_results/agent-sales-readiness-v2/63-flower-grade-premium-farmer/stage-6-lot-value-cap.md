# Stage 6 - Lot value cap

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `market-sale-paths.ts#settledLotPriceCents`, `#qualityAdjustedPriceCents`, `#gradeDiscountFromPriceCents`, `#DEFAULT_GRADE_DISCOUNT` (376).

## What works

`settledLotPriceCents` treats a lot's booked value as a cost basis: the payable is the **lower** of booked value and the graded engine quote, so a booked lot value can only reduce, never exceed, the quote. A zero quote stays zero even if the lot carries value or a counterparty floor. The grade discount is applied from the canonical table, and an unknown grade takes the default 5% haircut.

## What is broken

No defect: the cap is one-directional and grade-driven.

## Fix

None.
