# Findings and fixes - flower grade premium

Severity: Critical / High / Medium / Low, defect class labelled. No runtime probe was executed; seed convention `--seed 1`.

## Low

### F63-1 - Shared generic `cull` grade key erases flower provenance [silent default]
- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` has one `cull: 0.65` key; `market-sale-paths.ts#gradeMultiplier` (`:744-748`) resolves unknown labels through the 5% default.
- Fix: namespace flower grades (e.g. `flower:cull`) or carry a lot class into the lookup.

### F63-2 - `flowerLotGrade` is exported with no caller and produces an unpriceable composite [advisory-only helper]
- `src/farmbench/engine/flower-quality.ts#flowerLotGrade` (`:225-227`) returns `` `${cropId}:${grade}` ``; a search of `src/farmbench` finds only its definition.
- If that composite were ever stamped as a lot grade, `GRADE_DISCOUNTS` would miss it and apply the 5% default instead of the florist haircut.
- Fix: delete it, or teach `gradeDiscountRate` to split the composite and use the embedded grade.

## Passing checks (no finding)

- The florist ladder is in the one canonical table and is forwarded, not copied (`grade-discounts.ts:61-66`, `:84-85`; `market-sale-paths.ts`).
- Unknown grades get a haircut, never a premium (`market-sale-paths.ts:744-748`).
- Grade is read from the lot with a cull floor (`flower-quality.ts:235-250`).
- Standing scales the premium and is clamped 0..100 (`direct-channels.ts:87-107`, `:203-205`).
- Caller grade/price aliases are ignored and echoed (`market-channels.ts:924-932`).
- Booked value can only reduce the payable (`settledLotPriceCents`).
- Honey A/B/C/processing ladder is a live nearest analog (`apiary-quality.ts#honeyGrade`, `#buyerStandingPriceMultiplier` caller `registry-livestock-bees-actions.ts:1666`).
