# Surface 3 - cross-outlet parity

Design: `lat.md/marketing-channels.md` - every path prices from engine state; a caller
cannot mint cash by switching channel.

## Shared authority

Every cash crop outlet routes through the same pricing function,
`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 476), so the
graded quote and booked ceiling cannot differ by outlet:

- Spot: `src/farmbench/tools/registry/markets-tool-sell-spot.ts:632` and the engine `markets.ts#sellSpotLot` (`markets.ts:874`).
- Elevator: `src/farmbench/tools/registry/logistics.ts:1759` forwards `lot.valueCents` into the shared call.
- Direct channels: `src/farmbench/tools/registry/market-channels.ts:1207` forwards `lot.valueCents`.
- Specialty: `src/farmbench/tools/registry/markets-specialty.ts:1266-1299` builds the same input object (value, per-unit value, settled factor, quality index, grade, market quote, lot quality).
- Donation/neighbour/collateral/insurance: the shared consumption and lot gates
  (`food-safety.ts#sharedOutletLotBlock`, `lender.ts#collateralOutletLotDecision`,
  `community.ts#donationOutletDecision`).

`src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` is the one haircut
table, re-forwarded by `market-sale-paths.ts#GRADE_DISCOUNTS` (line 367), so a grade
cannot price differently by path.

## Runtime observation

A real `sell_bulk_lot` settled 3,800c for 100 kg, matching the catalog quote exactly
(`38 c/kg`). A real `get_nav_breakdown` before/after shows the inventory debit equal to
the cash credit (see [04-nav-leak.md](04-nav-leak.md)).

## Verdict

Parity is by construction - one function, one table. No outlet-specific price authority
was found in the inspected call sites.
