# Stage 2 - Honey grade: does `honeyGrade` mutate onto a sellable lot and change price?

## What the loop needs

Hive/storage conditions should produce a grade, the grade should be written on the inventory lot that is sold, and it should change the payable price.

## Source trace

- `src/farmbench/engine/apiary-quality.ts#honeyGrade` (128-180) grades A/B/C/processing from moisture, floral purity, crystallization, residue violation and smoke taint, with multipliers 1 / 0.9 / 0.72 / 0.4. Internal callers: `apiaryStorageQuality` (line 359), `honeyGradeFromHiveState` (703), and a projection at 282.
- Harvest: `src/farmbench/tools/livestock/registry-apiary-harvest.ts:261-289` grades every harvested entry plus its storage quality, takes the worst grade, computes `lotGradeMultiplier = min(gradeMultiplier(lotGrade), stored priceMultipliers)` and books `valueCents = baseValueCents * lotGradeMultiplier`; line 385 writes `grade: lotGrade` on the new inventory lot.
- Sale: `src/farmbench/tools/livestock/registry-livestock-sales.ts:226-241` (`honeyStateGrade`, worst grade over apiary entries, a declared grade may only lower it), line 660 feeds it into `productGrade`, and `settledLotPriceCents` applies `GRADE_DISCOUNTS`. The result echoes `honeyGradeMultiplier` at 1587.

## What works

The grade is a real lot mutation with a real booked-value and sale-price effect. A `processing` grade pays 0.4 and a residue violation can suspend the channel.

## What is broken or missing

- The sale grade is recomputed from current hive state at sale time, not read from the lot's persisted grade; `worstGrade([settledLotGrade, apiaryHoneyGrade])` includes the lot, so this is conservative, but a hive improving after harvest can still only be capped by the lot - fine. No defect found.
- The harvest result's `honeyGradeMultiplier` is a report field; price is already in the lot value and the canonical grade at sale (F-20-04: two tables that agree by value today).

## Fix

None required; keep the two tables identity-linked (or have the sale read `honeyGrade().priceMultiplier`).
