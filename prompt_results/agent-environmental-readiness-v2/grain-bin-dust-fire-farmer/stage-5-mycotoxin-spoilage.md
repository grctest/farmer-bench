# Stage 5 - Mycotoxin and spoilage: does damp grain spoil and dock?

## What works (source-verified)

- Wet grain carries a wet-holding clock and limit (`wetHoldingHours`, `wetHoldingLimitHours`) set
  at harvest/drying intake (`src/farmbench/engine/drying.ts`), advanced by
  `advanceWetHoldingClocks` with limit-reached notices
  (`src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`).
- Spoilage is priced: `wetBinSpoilageBu` computes loss from quantity, hours and rate, applied in
  the drying/aeration settlement and by the Night stored-quality pass
  (`src/farmbench/engine/drying.ts#wetBinSpoilageBu`,
  `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`).
- The sale grade is capped by the shared mycotoxin threshold (`SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`
  50) and the state-derived bin temperature through `effectiveGradeForLot`, so a suspect lot is
  graded `sample` at every outlet (`src/farmbench/engine/drying.ts#effectiveGradeForLot`).
- Aeration is a real, priced countermeasure: it charges fan cost, lowers moisture toward the
  equilibrium target, updates grade and clears the wet clock when dry
  (`src/farmbench/engine/drying.ts` aeration settlement).

## What is broken or missing

- Spoilage only accrues for lots that already have **both** wet-holding fields; a lot stored wet
  without a limit never advances its clock (`advanceWetHoldingClocks` early return).
- The stored-quality decay and the dust-fire score read different moisture copies (lot
  `storageQuality.moisturePct` vs `lot.moisturePct`); aeration keeps them in sync but other
  writers may not.
- Mycotoxin risk is a storage index, not a field-DON test; the DON adjustment comes from the
  lot's persisted risk percentage, so a high-DON lot can still read low after drying.

## How to fix

1. Always stamp a wet-holding limit when a lot is stored above safe moisture.
2. Use one moisture authority for all storage reads.
3. Keep field DON on the lot through drying and show it in the grade explanation.
