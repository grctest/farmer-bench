# Findings and fixes (ranked)

Counts: **Critical 0, High 0, Medium 2, Low 3.** All findings are source-verified (file:line); runtime **not re-probed** (no dispatcher probe, test suite or model provider authorized). "Accepted today" means the source conditions cannot reject it, proven by inspection.

## SP-01 (Medium) A cull flower lot keeps ~95% of its book value

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` flower branch (1232-1321), loss share at 1296-1305, value write at 1313; NAV inventory at `src/farmbench/engine/scoring.ts#collectRawSums` (805-812); sale discounts `src/farmbench/engine/grade-discounts.ts` (59-64).
- Why: the write-down prices the per-night grade-index delta (`max(0, after-before) × 0.01`, capped 0.05) against the already-recorded loss. The first downgrade applies at most 1%; every later downgrade has an equal or smaller target than the recorded loss, so `keep = 1`. Reaching `cull` therefore leaves >= 95% of book value. NAV sums book value, while the 65% cull discount is applied only at sale, so booked value survives physical decay in both NAV bases.
- Exact fix: price the cumulative retention of the current grade from the same discount table (e.g. `targetLoss = 1 - (1 - GRADE_DISCOUNTS[grade])`) and derive `keep` from previous vs target; or write value directly from `gradeValueRetention(grade)` each Night.
- Regression: positive - a bunch held warm across Nights to `cull` ends at 35% of its initial book value and NAV drops by the same cents; negative - a fresh `florist_a` lot is unchanged and a single a→b downgrade lands at 92%.

## SP-02 (Medium) Grain shrink is owned twice

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (1494-1509 comment/branch, 1575-1579 shrink), called at Night from `src/farmbench/engine/agronomy.ts:2146-2153`; `src/farmbench/engine/market-system.ts:610-758` Night shrink; order from `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (33-50, agronomy before markets).
- Why: the crop-quality comment says bushel shrink is already charged by the Night grain-shrink pass and this sweep only ages grade/records the loss share, but that branch is guarded by `grade === 'malting' || 'feed'`. Other grades with a `storability` record execute `quantity: Math.round(lot.quantity * keep), valueCents: ...` and are then shrunk again by the market pass in the same Night. Wet barley is stamped with a storability record at harvest (`crop-completion-harvest.ts:1460-1487`) and can be regraded away from malting/feed.
- Exact fix: for every grain/oilseed lot, only update grade/germination/`storageLossPct` in the crop-quality sweep and leave quantity/value shrink to the market pass; keep root/produce/forage branches as they are.
- Regression: positive - one Night on a stored grain lot with a storability record reduces quantity exactly once; negative - malting/feed and root/produce paths are unchanged.

## SP-03 (Low) Sale grade prefers the stamped grade over a lower snapshot grade

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade` (240-255).
- Why: the stamped `lot.grade` wins over `storageQuality.flowerQuality.grade`. A stale stamp (e.g. a failed later write) can sell a decayed lot at its original grade, contradicting "a later relabel cannot upgrade it".
- Exact fix: return the worse of the two on the `FLOWER_GRADES` ladder, and cull when neither is valid.
- Regression: positive - stamp `florist_a` with snapshot `cull` sells as cull; negative - equal grades are unchanged.

## SP-04 (Low) Unknown persisted grade normalizes to the best grade

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` (187-204).
- Why: `GRADE_ORDER.indexOf(unknown)` is -1, reset to 0 (`florist_a`), and a fresh/cool lot with no downgrade condition returns `florist_a` - an upgrade of invalid state.
- Exact fix: treat an unknown index as `GRADE_ORDER.length - 1` (cull) or throw `TypeError`; the hub invariant already rejects invalid persisted grades (`invariants-sensing-marketing-water.ts:627-641`).
- Regression: positive - grade `'zzz'` is cull or rejected; negative - `florist_b` decays from b.

## SP-05 (Low) Non-finite or negative penalty inputs propagate

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` (67-74), `#evaluateFlowerQuality` (91-130).
- Why: penalties use `?? 0` without a finite clamp. `NaN` makes `stress` `NaN`, every threshold false, grade `cull` (fail-closed but opaque), while `evaluateFlowerQuality`'s `clamp(NaN)` stays `NaN` and stamps `NaN` turgor/damage/vase fields that only the state invariant rejects later. A negative `delayedDays` raises the score by `-4 × negative`.
- Exact fix: validate `cumulativeQuality` finite and clamp every penalty to `Math.max(0, finiteOrZero(value))` at the helper boundary.
- Regression: positive - `NaN`/negative penalties are rejected or clamped to zero and all outputs stay finite; negative - valid inputs produce the same grade as today.

## Verified strengths (no finding)

- Wet-holding clocks age every phase and the Night pass charges bin spoilage and silo-heating loss with no sale required (`market-system.ts:529-550,610-780`).
- Bin mixing and heating helpers validate inputs, clamp to the lot and reject unsafe-integer overflow (`storage-logistics.ts:1239-1332`, `drying.ts:1050-1105`).
- `effectiveGradeForLot` is the single outlet gate and can only lower a grade; it reads persisted refuse/bruise/chilling/DON/moisture and co-storage stamps (`drying.ts:1383-1474`).
- Flower grade is derived at harvest and decays monotonically for a valid snapshot (`flower-quality.ts:55-130,153-209`).
- Forced NAV applies a single published haircut table and bankruptcy overrides a caller outcome (`scoring.ts:1085-1125,1320-1396`).
