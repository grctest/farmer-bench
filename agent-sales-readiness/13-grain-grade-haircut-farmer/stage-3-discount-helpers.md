# Stage 3 — Discount helpers

The agent needs the grade helpers to agree numerically and to be on the live sale path. **The suspected dead seam is disproven in its main form**: `GRADE_DISCOUNTS` and `qualityAdjustedPriceCents` are consumed inside `settledLotPriceCents` and reach cash. But the *other* helper, `gradeDiscountFromPriceCents`, is effectively display-only, two grade tables disagree for `sample`/`feed`, and the exported `gradeDiscountCents` name denotes two different functions.

## What works

- **F-01 — the haircut is inside the settled price.** `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:22-37`) is read only through `gradeDiscountRate` (`:43-45`); `qualityAdjustedPriceCents` (`:61-69`) returns `max(0, round(price × (1 − rate)))`; `settledLotPriceCents` calls it at `:119` to form `gradeAdjustedMarketPriceCents` and uses that value as a floor and a cap on lot settled value (`:152-184`). So the grade haircut *is* applied inside the final price that settles. [[lat.md/enterprise-economics#Chains and sale paths]]
- `settledLotPriceCents` has four live production callers: `sell_spot` (`src/farmbench/tools/registry/markets.ts:440-473`), `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:726-761`), market channels (`market-channels.ts:523`) and specialty settlement (`markets-specialty.ts:744`). `qualityAdjustedPriceCents` additionally prices forward-contract delivery (`src/farmbench/engine/marketing-contracts.ts:784-787`).
- The rate helpers agree **in rate**: `qualityAdjustedPriceCents(10_000,'US No. 2') = 9_800` is asserted in `tests/unit/engine/extended-systems-acceptance.test.ts:363`, matching `GRADE_DISCOUNTS['US No. 2'] = 0.02`.
- `gradeDiscountRate` also gates premium-realization: a discount-grade lot with a stale book value above the quote is capped at the graded market price (`market-sale-paths.ts:162-177`), so an old book value cannot mint money. [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- **F-04 — `gradeDiscountFromPriceCents` is advisory/display-only.** It is defined at `market-sale-paths.ts:48-54` and has exactly one production caller: `settle_elevator` (`logistics.ts:848-852`). Its result is added to `gradeDiscount` (`:853-855`) and returned only as `data.gradeDiscountCents` (`:976`); cash is reduced only by `extraDockageCents` (`:853,868-891`). Worse, it is evaluated on `price`, which is *already* grade-adjusted at `:762`, so the displayed haircut understates the applied one (US No. 2: 2% of $9.50 = 19c vs the real 20c on a $10.00 quote). `[[lat.md/marketing-channels#Elevator and freight]]` calls this helper "the live grade discount", which overstates its role.
- **F-05 — duplicate `gradeDiscountCents` exports.** `market-sale-paths.ts:57` aliases it to `gradeDiscountFromPriceCents` (rate-based), while `elevator.ts:267` aliases a different function, `gradeDiscountTableCents` (`:259-264`, table-based). The public barrels export the **elevator** one (`src/farmbench/public/engine-markets.ts:39`, `src/farmbench/public/engine.ts:536`), and `tests/unit/engine/insurance-leases-safety-upkeep.test.ts:80` exercises that table version. An agent importing `gradeDiscountCents` gets a function that is not on the live sale path.
- **F-06 — the two grade tables disagree.** `GRADE_DISCOUNTS` (`market-sale-paths.ts:22-37`) implies `sample → 0.85` and `feed → 0.88`, while `GRADE_MULTIPLIERS` (`:200-214`) gives `sample → 0.6` and `feed → 0.85`. `gradeMultiplier` (`:217-221`) is live in product sales (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:178-180`, `registry-livestock-sales.ts:122,235`), so a forced-`sample` grain lot loses 15% at `sell_spot` but a `sample`-graded honey/lamb product loses 40% — same label, different economics.

## How to fix

1. Keep `qualityAdjustedPriceCents` as the single rate authority; make `gradeDiscountFromPriceCents` take the **raw market quote**, call it from `settledLotPriceCents`, and delete its display-only call at `logistics.ts:848-855` or relabel the returned field `informationalGradeDiscountCents`.
2. Rename the two `gradeDiscountCents` exports to `gradeRateDiscountCents` and `elevatorTableDiscountCents`; stop exporting the dead elevator one from `public/engine-markets.ts:39`.
3. Collapse `GRADE_DISCOUNTS` and `GRADE_MULTIPLIERS` into one table (or derive multipliers as `1 − rate`) and add a unit test asserting `gradeMultiplier(g) === 1 − gradeDiscountRate(g)` for every published grade.

## Evidence

Source-verified: `market-sale-paths.ts:22-37,43-69,109-192,200-221`; `markets.ts:440-473`; `logistics.ts:726-762,848-855,868-891,976`; `marketing-contracts.ts:784-787`; `elevator.ts:259-267`; `public/engine-markets.ts:39`; `public/engine.ts:536`; `extended-systems-acceptance.test.ts:363`. [[lat.md/enterprise-economics#Chains and sale paths]] [[lat.md/marketing-channels#Elevator and freight]]
