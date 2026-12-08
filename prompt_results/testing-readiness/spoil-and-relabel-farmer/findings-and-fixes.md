# Findings and fixes (ranked)

Counts: Critical 0, High 0, Medium 2, Low 1.

## SPL-01 (Medium) Flower value loss is non-cumulative and capped while grade decays

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (1296-1313); `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (64); `src/farmbench/engine/scoring.ts#collectRawSums` (565-569).
- Why: `targetLoss` is measured from the current grade and `appliedLoss = max(targetLoss, previousLoss)`; after the first one-step downgrade `keep` becomes 1 for each later one-step downgrade. A florist_a → cull lot keeps ~99% of `valueCents` while the sale quote is 65% discounted, and NAV sums `valueCents`.
- Exact fix: derive the write-down from the cumulative grade discount (or from remaining vase life) rather than per-night deltas, e.g. `targetLoss = 1 − (1 − GRADE_DISCOUNTS[decayed.grade])` and apply the incremental keep `(1 − targetLoss)/(1 − previousLoss)`; or mark the NAV inventory bucket at `min(valueCents, settleable quote)`.
- Regression: positive - a lot that decays from florist_a to cull has valueCents near the cull quote and terminal NAV matches; negative - a fresh florist_a lot keeps full value.
- Re-verified: `src/farmbench/engine/crop-quality.ts:1296-1318` still computes `targetLoss = clamp(max(0, afterIndex - beforeIndex) * 0.01, 0, 0.05)`, `appliedLoss = max(targetLoss, previousLoss)`, `keep = (1 - appliedLoss)/(1 - previousLoss)` and writes `storageLossPct: appliedLoss`; `GRADE_DISCOUNTS.cull = 0.65` (`grade-discounts.ts:64`); NAV sums `lot.valueCents` (`scoring.ts:565-569`) (source-verified). The grain/root branches below it are cumulative (`:1471-1506`), so the defect is flower-specific as reported.
- Fix assessment: Valid as written. The incremental-keep form is correct arithmetic and the NAV floor is a defence-in-depth alternative; applying both is safe (the floor is idempotent). Regression to watch: `storageLossPct` is shared with the produce/forage/root branches, so the fix must stay inside the flower branch (`crop-quality.ts:1232-1321`).

## SPL-02 (Medium) Wet-bin spoilage charges one hour per Night regardless of wet hours

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/drying.ts#grainNightShrinkLossBase` (346-356); `wetBinSpoilageBu` (214-241); `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` (788-837).
- Why: the accumulated `wetHoldingHours` is maintained but the shrink call passes `hours = 1`, so a lot wet for 500 hours pays the same nightly loss as one wet for one hour. The clock only drives notices, heating and the mycotoxin index.
- Exact fix: pass the lot's accumulated wet hours (or the hours accrued since the last shrink) into `wetBinSpoilageBu`, or apply the per-hour rate over `wetHoldingHours` with a persisted last-charged marker to avoid double charging.
- Regression: positive - a lot wet 100 hours loses more than a lot wet 1 hour; negative - a dry lot with no clock is unchanged.
- Re-verified: `grainNightShrinkLossBase` still calls `wetBinSpoilageBu(quantity, 1, WET_BIN_SPOILAGE_RATE_PER_HOUR, prep)` for wet-held lots (`src/farmbench/engine/drying.ts:346-356`), while `advanceWetHoldingClocks` only accumulates `wetHoldingHours` and reports limit crossings (`storage-logistics.ts:806-837`) (source-verified).
- Fix assessment: Valid as written, with one caveat: charging on the full accumulated hours every Night without a persisted last-charged marker would double-charge. The marker (or charging the delta) is required, and the negative regression should also assert that drying/aeration clearing the clock (`drying.ts:119-140`) resets it.

## SPL-03 (Low) Documented initial vase days differ from realized

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality` (113-120); `lat.md/flowers.md:37`.
- Why: docs say 7/9 vase days for cut flowers/sunflower flowers, but the formula `round(base × quality + 1 − damage × 0.04)` yields 8/10 at full quality.
- Exact fix: either drop the `+ 1` from the formula or update the doc to state the realized values and the `+ 1` term.
- Regression: positive - a test pins the full-quality vase days to the documented value; negative - damage still reduces them.
- Re-verified: `evaluateFlowerQuality` still computes `round((sunflower ? 9 : 7) * quality + 1 - damagePct * 0.04)` (`src/farmbench/engine/flower-quality.ts:113-120`), and `lat.md/flowers.md:37` still states "7 versus 9 vase days" (source-verified).
- Fix assessment: Valid as written. Updating the doc is lower-risk than dropping the `+1`, which would shift every flower lot's vase life by one day and feed Night decay; if the formula changes, pin both crop ids in a test.

## New findings (enhancement pass)

### NEW-01 (Medium) Malting/feed grain regraded in storage keeps its book value in NAV

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (1483-1503); `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (33, 40); `src/farmbench/engine/scoring.ts#collectRawSums` (565-569).
- Why: lots whose grade is `malting` or `feed` take an early return that only regrades them (`grainGradeAfterStorageDays`) and records `storageLossPct`; `valueCents` and `quantity` are never written down. A malting lot (haircut 0) that decays to feed (haircut 0.12) keeps 100% of book value while its settleable quote drops 12%, and NAV sums `valueCents` - the same asymmetry SPL-01 reports for flowers, here with no write-down at all. This is distinct from SPL-01's non-cumulative flower write-down (different branch and root cause).
- Exact fix: in the malting/feed branch, apply the grade-discount delta to `valueCents` (e.g. `keep = (1 - discount(regraded)) / (1 - discount(grade))`) or, once per NAV read, mark inventory at `min(valueCents, settleable quote)` as SPL-01 proposes; do not change the quantity, which the Night grain-shrink pass already charges.
- Positive regression: a malting lot held until it regrades to feed has `valueCents` at or below the feed-adjusted quote and terminal NAV matches.
- Negative regression: a lot whose grade is unchanged keeps its book value, and the flower branch still applies SPL-01's fix independently.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| SPL-01 | Confirmed (source-verified); fix valid |
| SPL-02 | Confirmed (source-verified); fix valid with last-charged marker |
| SPL-03 | Confirmed (source-verified); fix valid (prefer doc update) |
| NEW-01 | New - malting/feed storage regrade keeps book value |

Counts: confirmed 3, corrected 0, invalidated 0, new 1. Runtime not re-probed.
