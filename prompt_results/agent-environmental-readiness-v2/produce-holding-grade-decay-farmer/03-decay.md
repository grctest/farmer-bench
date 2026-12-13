# Stage 3 - Decay

Does `produceHoldingLoss` change the persisted grade on the Night cadence?

**Verdict: YES.** The Night pass writes loss, chilling share, grade and value back onto the
persisted lot.

## Source path

`src/farmbench/engine/agronomy.ts` calls `advanceStoredCropQuality` only when
`completedClock.phase === 'night'` (lines 2148-2153). In
`src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, the produce branch (lines
1367-1412):

- resolves the profile and calls `produceHoldingLoss` with `holdingHours = elapsed * 24`
  and the recorded temperature/RH;
- folds in a harvest bruise floor and prior chilling share;
- returns early when the new loss does not exceed the persisted one (monotone);
- otherwise applies `keep = (1 - bruisedLoss) / (1 - previousLoss)` to `valueCents`,
  overwrites `grade` when the outcome names one, and persists
  `storageQuality.storageLossPct` and `chillingPct`.

## What works

- The loss is cumulative and monotone: previous loss is never reduced, and a repeated
  Night cannot double-apply the same interval.
- The grade is written to the lot, not only described, and the chilling share is persisted
  so `effectiveGradeForLot` (`src/farmbench/engine/drying.ts`, lines 1432-1463) can cap the
  grade at every outlet.
- `valueCents` falls, and `computeNav` (`src/farmbench/engine/scoring.ts#computeNav`)
  values inventory from the lot value, so NAV follows.

## What is weak

- Only `valueCents` changes; `quantity` is untouched for produce (unlike forage and root
  paths). A fully rotted lot still has its full physical quantity and can be sold at the
  discounted grade.
- The loss is computed from the *total* elapsed time since `storedDay` every night, then
  diffed against the persisted loss. Because the profile curve is nonlinear in hours, this
  is correct only while `storageLossPct` equals the curve at the previous elapsed time; a
  bruise floor or a changed holding temperature makes the persisted loss diverge from the
  curve, and the diff then applies a path-dependent loss. This is a modelling subtlety, not
  a crash (Low).
- Holding hours come from whole days (`elapsed * 24`), so the sub-day phase clock does not
  matter (acceptable for a Night-only pass).

## References

- Design intent: `lat.md/crops.md#Yield and harvest` (harvest quality overlay),
  `lat.md/finance.md#Night settlement`.
- Source: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`,
  `src/farmbench/engine/crop-quality.ts#produceHoldingLoss`.
