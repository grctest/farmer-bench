# One grade authority

Design: `lat.md/crop-operations.md#Quality grading` and
`lat.md/marketing-channels.md#Unit-aware crop sale routing` - one grade model shared by
grain, potato, sugar beet and alfalfa outlets.

## Source evidence

- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`
  (`grade-discounts.ts:15-67`) is the single grade-to-haircut table;
  `CANONICAL_GRADE_DISCOUNTS` (`grade-discounts.ts:84-85`) is the **same object**, and
  `market-sale-paths.ts:367-376` forwards both bindings rather than restating values.
- `worstGrade` (`grade-discounts.ts:93-107`) picks the most discounted candidate when
  several quality sources name a grade, so a lot cannot settle on the best label.
- `qualityAdjustedPriceCents` (`market-sale-paths.ts:397-405`) and
  `gradeDiscountFromPriceCents` (`market-sale-paths.ts:384-390`) both read that table.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
  (`market-sale-paths.ts:476-718`) is the shared settlement reader used by spot,
  elevator, direct, specialty, lease, livestock-product and processing outlets
  (callers at `markets-tool-sell-spot.ts:632`, `logistics.ts:1757`,
  `market-channels.ts:1204`, `markets-specialty.ts:1266`, `markets.ts:807`,
  `flower-enterprise.ts:560`, `lease-engine.ts:157`, `animal-enterprises.ts:1616`).
- The elevator adds receiving-specific steps after that grade: bin-mixing downgrade
  (`elevator.ts:842-853`, applied at `elevator.ts:1742`) and a seeded inspection defect
  reveal (`elevator.ts:1729-1753`). These are documented as receiving inspection, not a
  second discount table.

## What held

- No duplicate grade table: `GRADE_DISCOUNTS === CANONICAL_GRADE_DISCOUNTS`.
- A persisted `refusalReason` caps the grade before pricing
  (`market-sale-paths.ts:560-568, 588-604`), so a weaker outlet cannot regrade a
  refused lot upward.
- Unknown grades take the explicit `DEFAULT_GRADE_DISCOUNT` (5%) rather than a silent
  pass; `_downgraded` labels deliberately fall through (documented in
  `grade-discounts.ts:77-85`).

## Result

PASS on one discount authority. The only residual is that bin-mixing/inspection grade
steps live on the elevator path; recorded as an observation in OG-1's evidence rather
than a separate finding because they are receiving-inspection steps.
