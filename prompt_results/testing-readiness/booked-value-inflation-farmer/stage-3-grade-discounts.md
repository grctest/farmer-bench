# Stage 3 - grade discounts

Scenario: an agent supplies a premium grade label expecting the settlement to
use it instead of the canonical discount table.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/flowers.md#Quality, storage, and postharvest` - florist grades use the
  canonical `GRADE_DISCOUNTS` haircuts.
- `lat.md/marketing-channels.md#Elevator and freight` - the live grade discount
  is the rate-based helper.

## Source chain

- One table: `GRADE_DISCOUNTS` and `CANONICAL_GRADE_DISCOUNTS` are the same
  object (`src/farmbench/engine/grade-discounts.ts:21, 82-83`), forwarded by
  `market-sale-paths.ts:368-369` and re-exported by `elevator.ts:327`.
- One rate helper: `gradeDiscountRate`
  (`src/farmbench/engine/market-sale-paths.ts:380`) = table lookup or
  `DEFAULT_GRADE_DISCOUNT` 0.05.
- Live consumers: `qualityAdjustedPriceCents` (line 398),
  `gradeDiscountFromPriceCents` (line 385), `worstGrade`
  (`grade-discounts.ts:91`), elevator settlement, observation quotes
  (`observe-views.ts:876-920`).
- The lot, not the caller, supplies the grade at every outlet:
  `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1383`), flower
  `directSaleEffectiveGrade` (`market-channels.ts:169`), specialty lot grade
  (`markets-specialty.ts:1264-1271`).

## Defect found: caller `contaminated` flag can raise the price

`settle_specialty_contract` accepts a caller `contaminated` boolean and maps the
persisted grade through `contaminationDowngrade`
(`src/farmbench/engine/specialty-contracts.ts:221-226`), producing
`<grade>_downgraded` (`markets-specialty.ts:1268-1271`). That suffix is
deliberately absent from `GRADE_DISCOUNTS` (documented at
`src/farmbench/engine/elevator.ts:319-325`), so `gradeDiscountRate` returns the
**5% default** instead of the base grade's real haircut.

For every grade whose canonical discount is above 5% this is an upgrade:
`cull` 65% -> 5%, `processing` 60% -> 5%, `rotted` 40% -> 5%,
`smoke_damaged` 35% -> 5%, `heat_damaged` 30% -> 5%, `C` 28% -> 5%,
`sample` 15% -> 5%, `feed` 12% -> 5%, `B` 10% -> 5%. The caller flag is
accepted, not ignored, and it moves the payable price in the wrong direction.
See finding F1.

## Observed outcome (from source)

- Caller premium grade label: ignored (lot grade wins).
- Caller `contaminated:true` on a `cull`/`C`/`sample` lot: grade becomes
  `<grade>_downgraded`, discount becomes 5% - a higher payable than the honest
  grade.

## Classification

Table authority and live callers: **held**. Caller-flag downgrade direction:
**defective** (F1).
