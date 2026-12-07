# Findings and fixes (ranked)

Counts: Critical 0, High 0, Medium 2, Low 1.

## SPL-01 (Medium) Flower value loss is non-cumulative and capped while grade decays

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (1296-1313); `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (64); `src/farmbench/engine/scoring.ts#collectRawSums` (565-569).
- Why: `targetLoss` is measured from the current grade and `appliedLoss = max(targetLoss, previousLoss)`; after the first one-step downgrade `keep` becomes 1 for each later one-step downgrade. A florist_a → cull lot keeps ~99% of `valueCents` while the sale quote is 65% discounted, and NAV sums `valueCents`.
- Exact fix: derive the write-down from the cumulative grade discount (or from remaining vase life) rather than per-night deltas, e.g. `targetLoss = 1 − (1 − GRADE_DISCOUNTS[decayed.grade])` and apply the incremental keep `(1 − targetLoss)/(1 − previousLoss)`; or mark the NAV inventory bucket at `min(valueCents, settleable quote)`.
- Regression: positive - a lot that decays from florist_a to cull has valueCents near the cull quote and terminal NAV matches; negative - a fresh florist_a lot keeps full value.

## SPL-02 (Medium) Wet-bin spoilage charges one hour per Night regardless of wet hours

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/drying.ts#grainNightShrinkLossBase` (346-356); `wetBinSpoilageBu` (214-241); `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` (788-837).
- Why: the accumulated `wetHoldingHours` is maintained but the shrink call passes `hours = 1`, so a lot wet for 500 hours pays the same nightly loss as one wet for one hour. The clock only drives notices, heating and the mycotoxin index.
- Exact fix: pass the lot's accumulated wet hours (or the hours accrued since the last shrink) into `wetBinSpoilageBu`, or apply the per-hour rate over `wetHoldingHours` with a persisted last-charged marker to avoid double charging.
- Regression: positive - a lot wet 100 hours loses more than a lot wet 1 hour; negative - a dry lot with no clock is unchanged.

## SPL-03 (Low) Documented initial vase days differ from realized

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality` (113-120); `lat.md/flowers.md:37`.
- Why: docs say 7/9 vase days for cut flowers/sunflower flowers, but the formula `round(base × quality + 1 − damage × 0.04)` yields 8/10 at full quality.
- Exact fix: either drop the `+ 1` from the formula or update the doc to state the realized values and the `+ 1` term.
- Regression: positive - a test pins the full-quality vase days to the documented value; negative - damage still reduces them.
