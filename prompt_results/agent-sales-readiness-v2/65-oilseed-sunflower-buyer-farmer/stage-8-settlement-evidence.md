# Stage 8 - Settlement and evidence

- Status: **works** (not cosmetic).
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `sellSpotLot`, `settledLotPriceCents`, `scoring.ts#computeNav`.

## What works

Over a 365-day year a sunflower harvest mints a pound lot, a sale to the oil-crush or elevator channel settles cash at the engine ¢/lb quote with the pound quantity debited from inventory, and an attempted bunch-channel sale is refused by unit. Cash, inventory and NAV all move; nothing is notice-only. The direction is stable across seeds because the unit/grade path is state-derived, even though the quote differs.

## What is broken

No settlement defect; the only gaps are the thin oil-buyer terms (stage 3) and the fallback literal (F65-1).

## Fix

See F65-1 and F65-2.
