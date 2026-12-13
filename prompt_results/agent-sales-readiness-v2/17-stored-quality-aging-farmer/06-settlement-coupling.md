# Stage 6 - Settlement coupling: does the elevator price the regraded value, not the harvest grade?

## What the loop needs

The price paid must be derived from the lot's *current* grade after aging, not a snapshot taken at harvest.

## Source trace

- `src/farmbench/engine/drying.ts#effectiveGradeForLot` reads `lot.grade` at sale time and caps it by persisted refusal/bruise/chilling/mycotoxin state.
- `src/farmbench/engine/markets.ts#spotQuoteForLot` builds the quote from `effectiveGradeForLot` and `settledLotPriceCents`.
- `sell_spot` (`markets-tool-sell-spot.ts`) recomputes `settlementGradeCapForLot` from the live lot and uses the engine quote.
- `settle_elevator` (`logistics.ts:1738-1750`) starts from `effectiveGradeForLot(lot)`, applies bin mixing (`binGradeAfterMixing`) and inspection reveal, then prices through `settledLotPriceCents` (lines 1754-1791); the ticket prints the haircut.
- Nothing caches a harvest grade on the sale path: `InventoryLotState.grade` is the single field, mutated by the Night passes.

## What works

The settlement path reads the aged grade and the aged moisture; there is no stale harvest-grade cache. `lat.md/enterprise-economics.md` ("Chains and sale paths") describes this engine-quote authority, and the code matches.

## What is broken or missing

For malting/feed lots, the regrade happens without the parallel value write-down (Stage 3), so the *quote* falls but the lot's booked NAV does not. Settlement cash is right; NAV is stale.

## Fix

See F-17-04: write the value loss when the malting/feed grade is aged.
