# Stage 2 — Honey grade

**Prompt stage:** trace `honeyGrade`; does the grade mutate onto a sellable lot and change price?

**Stage verdict: WORKS (with duplicated tables).** The grade is persisted on the apiary entry, stamped
on the harvested inventory lot and re-applied at sale. It changes the payable quote.

## What the docs intend

- `lat.md/livestock.md` (Apiary): "saleable honey by `harvestCapacity` and `buyerStanding`"; honey
  grade comes from persisted hive/care state, not a caller label.
- `lat.md/enterprise-economics.md` (Apiary quality): `honeyGrade` is the engine authority; A/B/C/
  processing multipliers are 1/0.9/0.72/0.4 and "a grade downgrade always cuts payable cash".

## Traced reality

1. Daily tick: `src/farmbench/engine/bees.ts#createApiarySystem` → `updateColony` →
   `settleApiaryWinterAndStorage` (`bees-winter-storage.ts` 14–145) computes storage quality and the
   colony record writes `honeyGrade: stored.grade` (`bees.ts` 1546–1548).
2. Harvest: `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` builds
   `gradeForEntry` (261–268), takes the worst grade over harvested and stored qualities (275–288),
   stamps the new lot with `grade: lotGrade` and a grade-derived `valueCents` (377–390).
3. Sale: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` computes
   `settledLotGrade` from the lots and `apiaryHoneyGrade` from live hive state (`honeyStateGrade`,
   233–250), folds `productGrade = worstGrade([settledLotGrade, apiaryHoneyGrade])` (673–676), and
   passes it to `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (476–718), which
   applies the shared grade haircut (572–575, 700–717).
4. The shared table `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` has A/B/C/processing =
   0/0.10/0.28/0.60 (28–46), i.e. multipliers 1/0.9/0.72/0.4.

## What works

- Grade mutates onto a sellable lot and reaches the settled quote. A processing-grade honey lot pays
  0.4× the catalog base instead of 1×.
- A caller grade can only lower the settled grade: `honeyStateGrade` keeps the declared entry grade
  only when it is no better than the state-derived one (243–247), and `sell_product` echoes
  caller-supplied `honeyGrade` into `ignoredCallerArgs` (`registry-livestock-sales.ts` 487–515).

## What is broken or missing for an AI agent

- **F6a Three independent honey multiplier tables.** `apiary-quality.ts#honeyGrade` hard-codes
  1/0.9/0.72/0.4 (205–210); `grade-discounts.ts#GRADE_DISCOUNTS` (28–46) feeds
  `market-sale-paths.ts#GRADE_MULTIPLIERS` (729–737); `scoring.ts#HONEY_GRADE_FACTORS` repeats it for
  NAV (418–424). They agree today but nothing keeps them equal.
- **F9 Whole-farm worst grade.** `honeyStateGrade` grades every apiary entry, including zero-population
  and rented-out colonies (233–250), and the sale prices the worst matching lot across all honey
  inventory (653–676). One bad lot depresses every honey sale, and `lotId` is not honoured.
- **F11a Two floral-purity defaults.** `honeyGrade` defaults purity to 90 (`apiary-quality.ts` 183),
  while `honeyGradeFromHiveState` defaults it to 92 (750).

## Fix

- Export one `HONEY_GRADE_MULTIPLIERS` from `apiary-quality.ts` derived from
  `GRADE_DISCOUNTS`, and use it in `scoring.ts` and the storage helpers.
- Compute `honeyStateGrade` over positive-population, non-rented colonies, or better, price each
  consumed lot with its own stamped grade.
- Pass one default floral purity (92) through both grading entry points.

**Evidence:** source-verified; the fixed-input probe reproduced `honeyGrade(19%) = B/0.9`,
`21% = C/0.72`, `23% = processing/0.4` and `gradeMultiplier` identical for A/B/C/processing.
