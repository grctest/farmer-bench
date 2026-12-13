# Stage 7 - Timing payoff under `--seed 1`

## What the loop needs

Early sale, late-aged sale and dried-late sale must show real cash gaps. The prompt asks for a seed-1 comparison; the rerun rules forbid dispatcher probes, so this is a **source-level comparison - not re-probed**.

## Source-level comparison

Grade ladder (`src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays`) and discounts (`src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`), ordinary (non storage-sensitive) grain at a 500 c/bu quote:

| Scenario | Grade | Haircut | Approx price |
| --- | --- | --- | --- |
| Early sale | US No. 1 | 0 | 500 c/bu |
| 60-119 days | US No. 2 | 0.02 | 490 c/bu |
| 120-179 days | US No. 3 | 0.05 | 475 c/bu |
| 240+ days | sample | 0.15 | 425 c/bu |

Plus the nightly physical shrink and loss ledger (`grainNightShrinkLoss`, `postMarketRealizedLoss`) that reduces quantity and NAV every Night. A storage-sensitive crop reaches the same steps at 40/80/160 days.

- **Early vs late-aged:** about 75 c/bu of grade haircut by day 240, plus shrink.
- **Dried late:** drying resets the clock but, for an already-aged grade, `grainGradeAfterDrying` returns it unchanged (Stage 4), so the late-dried sale pays the same aged price minus drying fee and fuel. Drying is only a payoff if done before the grade falls (or on a `high moisture` lot).

The gaps are real in the source; the exact seed-1 cents were not measured.

## What works

Aging has a real, monotone price cost and drying has a real cost, so timing is a real decision.

## What is broken or missing

The "dry late to recover" option in the prompt's hypothesis does not exist for aged grain (F-17-01); late drying is strictly worse than not drying.

## Fix

See F-17-01; then re-run the seed-1 comparison in a normal session where dispatcher probes are allowed.
