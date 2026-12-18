# Stage 5 — Quality multiplier

**Prompt stage:** find live callers of `gradeMultiplier` on the persisted honey grade; does it reach
the settlement price?

**Stage verdict: PARTIAL.** `honeyGradeMultiplier` in the sale result is a readout, not the priced
multiplier. The same grade does reach settlement through `productGrade` → `settledLotPriceCents`,
so grade-to-price transmission is real, but the reported multiplier can disagree with the one paid.

## What the docs intend

- `lat.md/enterprise-economics.md` (Apiary quality): a grade downgrade always cuts payable cash.
- `lat.md/marketing-channels.md` (Direct channels): the channel price is handed to
  `settledLotPriceCents`, so standing is applied once and grade is priced there.

## Traced reality

- Readout: `src/farmbench/tools/livestock/registry-livestock-sales.ts` 1550–1552 publishes
  `honeyGradeMultiplier: gradeMultiplier(apiaryHoneyGrade)` in the result `data`. Nothing reads that
  field back (`grep honeyGradeMultiplier` → only the harvest result and this line).
- Priced path: the same `apiaryHoneyGrade` is folded into `productGrade` at 673–676, passed to
  `settledLotPriceCents` (678–683), and the returned `priceCentsPerUnit` becomes `settledUnitCents`
  (701), which enters `baseRevenueCents` (1242–1245).
- `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` (744–748) reads
  `GRADE_MULTIPLIERS` (729–737), which is derived from `GRADE_DISCOUNTS`.
- The harvest result also publishes `honeyGradeMultiplier: lotGradeMultiplier`
  (`registry-apiary-harvest.ts` 405–415), where the value is used for the lot book value (285–289).

## What works

- Grade reaches the cash price: the grade haircut is applied inside `settledLotPriceCents` before
  the band premium is applied by the caller.
- Caller grades cannot upgrade the settled grade (see Stage 2).

## What is broken or missing for an AI agent

- **F6c The advertised multiplier is not the settled multiplier.** `honeyGradeMultiplier` reports
  `gradeMultiplier(apiaryHoneyGrade)` while settlement prices
  `worstGrade([settledLotGrade, apiaryHoneyGrade])`. If the stored lot is C and the hive is A, the
  result says 1.0 while the price is 0.72×. An agent tuning hive health to improve the reported
  number may see no cash change.
- **F6a Table duplication** (also in Stage 2): the honey grade factor table exists in
  `apiary-quality.ts` 205–210, `grade-discounts.ts` 28–46 (via `market-sale-paths.ts` 729–737) and
  `scoring.ts` 418–424.

## Fix

- Report the multiplier actually used: compute `pricedGrade = worstGrade([settledLotGrade,
  apiaryHoneyGrade])` once, publish `honeyGradeMultiplier: gradeMultiplier(pricedGrade)` and
  `honeyGrade: pricedGrade`, and pass the same value to `settledLotPriceCents`.
- Export one multiplier table and consume it from both the sale and scoring.

**Evidence:** source-verified; probe confirmed `gradeMultiplier` = 1/0.9/0.72/0.4 for
A/B/C/processing.
