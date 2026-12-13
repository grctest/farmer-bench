# Stage 4 - Fish grade: does `fishGrade` change price or buyer acceptance?

## What the loop needs

Pond health should grade the harvest, the grade should change what is paid, and a bad grade should have a reachable remedy.

## Source trace

`src/farmbench/engine/animal-enterprises.ts#fishGrade(healthPct)` (366-372) maps health >=85 -> A, >=70 -> B, else C.

Live callers:

- `harvestFishPond` (`animal-enterprises.ts:1336-1350`): grade (or an immature B/C) sets the harvested lot value = lb x provisional price x `FISH_GRADE_MULTIPLIER`.
- `observe-alerts.ts:1819`, `:2380` and `observe.ts:3818`: readouts/alerts.
- Sale: `sellFish` (`animal-enterprises.ts:1554-1640`) re-applies `FISH_GRADE_MULTIPLIER[lot.grade]` to the market quote and settles through `settledLotPriceCents`; `fishLotConsumptionBlock` (1538-1551) refuses a lot graded `C` with `UNSOUND_LOT` and `enablingTool: manage_fish_pond`.

## What works

The grade genuinely changes the price (A 1.1, B 1.0, C 0.85 on both the booked value and the sale quote) and C is a hard sale block.

## What is broken or missing

**A C-grade harvested fish lot is a permanent dead end (F-21-01).** The lot grade is stamped at harvest and pond management cannot change it; there is no disposal tool for fish lots. Worse, `sellFish` has no lot selection, so a single C lot blocks the sale of every fish lot in the call until the remaining quantity is exhausted before it in array order. The enabling tool named by the block cannot resolve the condition.

## Fix

Add a paid disposal or re-grading path for C fish lots (e.g. render/compost at zero value, like `dispose_contaminated_eggs`), accept a `lotId` in `sell_fish`, and skip rather than block unrelated sound lots.
