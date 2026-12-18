# Stage 5 — Grade truth

Question: does the oilseed lot's stored grade price the sale, with no ornamental flower
grade leaking into the oil quote?

## What works

- The sale grade is derived from persisted lot state by
  `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1382-1420+`): it starts from the
  lot's stored grade and caps it at `sample` for persisted refusal, bruise/chilling and
  bin-air/mycotoxin risk. A caller cannot hand in a grade label.
- The resulting grade feeds `settledLotPriceCents` through the canonical
  `GRADE_DISCOUNTS` table, which is one identity-checked object shared by every sale path
  (`lat.md/catalog-domains.md#Operations catalogs`), so a grade cannot price differently
  by outlet.
- Ornamental grades (`florist_a/b/c`, `cull`) are only accepted on the bunch channels
  (`accepted_grades` in `markets.json`); they have no route onto the `sunflower` product.

## Gaps

- An ornamental grade presented on an oilseed lot would fall through the canonical table
  to `DEFAULT_GRADE_DISCOUNT` rather than being rejected as a wrong-family grade. That is
  a silent fallback (5%) rather than a hard rejection.
- Sunflower has no crop-specific grade band: it is priced like any other grain.

## Fix

- Add a grade-family check at lot creation/sale: ornamental grades are only valid for
  ornamental products, and grain grades only for grain/oilseed products; refuse with a
  named code instead of falling back to the default discount.
- Publish a sunflower quality band if oil content or test weight is meant to price the
  oil lot.

Symbols inspected: `drying.ts#effectiveGradeForLot`; `grade-discounts.ts#GRADE_DISCOUNTS`;
`market-sale-paths.ts#settledLotPriceCents`; `markets.json`.
