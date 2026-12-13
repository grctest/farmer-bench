# Stage 3 - Grade after days: is `grainGradeAfterStorageDays` written onto the sellable lot?

## What the loop needs

The day-based regrade ladder must be applied to the lot the agent later sells, and the lot's value must follow the grade so NAV and the sale quote agree.

## Source trace

`src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` (lines 2786-2812): US No. 1 -> US No. 2 at 60 days, US No. 3 at 120, sample at 240; US No. 2 -> US No. 3 at 120, sample at 240; US No. 3 -> sample at 180; malting -> feed at 180, sample at 365; feed -> sample at 365; `storage_sensitive` lots age 1.5x. Returns the input for every other grade.

Live callers:

- `src/farmbench/engine/crop-quality.ts:1487` and `:1513` inside `advanceStoredCropQuality` (writes `grade` onto the lot).
- `src/farmbench/engine/market-system.ts:252` inside `ageStoredGrainGradesNight` (writes `grade` onto the lot, called at line 761).

Settlement reads the persisted grade: `src/farmbench/engine/drying.ts#effectiveGradeForLot` -> `src/farmbench/engine/markets.ts#spotQuoteForLot` -> `settledLotPriceCents` (grade multiplier), and `settle_elevator` (`logistics.ts:1738-1750`) applies bin mixing and inspection on top.

## What works

The regrade is written onto the actual inventory lot, and settlement prices that same lot, so aging does reach the sale.

## What is broken or missing

- In `advanceStoredCropQuality` the malting/feed branch (lines 1483-1504) updates `grade` and `storageLossPct` but leaves `valueCents` and `quantity` untouched. The lot's booked NAV therefore stays at the pre-aging value while its realizable price has fallen - and NAV is the score (README "Scoring"). The general branch does write the loss, so the treatment is inconsistent within one function (F-17-04).
- The observation does not show which writer last aged a lot, making the regrade hard to audit.

## Fix

Apply the same `keep`-based value write-down in the malting/feed branch, or persist a `gradeValueFactor` that `computeNav` reads; publish `lastAgedDay` and the aging source on the lot.
