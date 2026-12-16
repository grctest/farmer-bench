# Path 1 - One grade authority

Claim under test: the same persisted lot grades identically at every outlet
before channel-specific docks (`lat.md/crop-operations.md#Quality grading`).

## Source evidence (source-verified)

- `CANONICAL_GRADE_DISCOUNTS` is the identity-checked `GRADE_DISCOUNTS` object
  (`src/farmbench/engine/grade-discounts.ts:84-85`), forwarded as
  `market-sale-paths.ts#GRADE_DISCOUNTS`. No second table exists.
- `qualityAdjustedPriceCents(price, grade)` = `round(price * (1 - discount))`
  via `gradeDiscountRate`, with `DEFAULT_GRADE_DISCOUNT` (0.05) for an unknown
  grade.
- `settledLotPriceCents` (`market-sale-paths.ts:476`) resolves the lot grade
  from persisted lot truth: DON risk, malting germination, bruise, severe
  moisture and the crop refusal matrix; the caller grade label cannot clear
  them.
- Callers of `settledLotPriceCents` include `sell_spot`
  (`markets-tool-sell-spot.ts:632`), spot settlement (`markets.ts:874`),
  specialty (`markets-specialty.ts:1270`), market channels
  (`market-channels.ts:1204`), elevator/haul logistics (`logistics.ts:1757`),
  flowers (`flower-enterprise.ts:560`), livestock products
  (`registry-livestock-sales.ts:663`), leases (`lease-engine.ts:157`) and fish
  (`animal-enterprises.ts:1608`).

## Observed state changes

Each sale consumes the named lot and posts cash; the grade used is returned in
the settlement data.

## Rejection codes

`CROP_QUALITY_REFUSED`, `UNSELLABLE_CROP`, `NO_CONTRACT`, plus per-outlet bushel
and hold blocks.

## Score effect

Cash and inventory move on one graded price; a wrong grade would move NAV.

## Verdict

PASS (source-verified). The grade ladder is one table and one resolver.
