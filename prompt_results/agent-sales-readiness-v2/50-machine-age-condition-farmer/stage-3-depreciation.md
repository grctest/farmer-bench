# Stage 3 - Depreciation

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR` (1819), `AUCTION_MIN_AGE_FACTOR` (1821), `#auctionRealisedGrossCents` (1938-1994).

## What works

`ageFactor = max(0.4, 1 - ageYears * 0.04)` is multiplied into the realised auction gross alongside condition, hours and seeded noise, so a machine two years older realises 8% less at the same book, condition and hours (until the 0.4 floor at 15 years). The persisted acquisition date is passed by `settle_machine_auction` (`machinery-auction.ts:222-228`), so age is calendar age where known rather than only an hours proxy.

## What is broken

No defect: the constant has a live settlement caller, and the floor bounds total age loss at 60%.

## Fix

None required.
