# Flowers

Cut-window grading, warm-hold decay and the value written down for ornamental lots. Result: **partially functional** (`SP-01`, `SP-03`, `SP-04`, `SP-05`).

Docs: [[flowers#Ornamental flower enterprise#Quality, storage, and postharvest]], [[flowers#Ornamental flower enterprise#Markets and settlement]], [[crops#Crops and soil#Crop quality and rotation memory]], [[scoring#Scoring and benchmark#NAV and outcomes]].

## Grade at harvest

`src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` (55-79) scores `cumulativeQuality × 100` minus infection, hail, frost, water-stress, 4 points per delayed day and the calibrated flowering-heat loss, then assigns `florist_a/b/c` at 88/72/50 and `cull` below. `evaluateFlowerQuality` (85-130) stamps the immutable snapshot (grade, turgor, stem length, bloom count, damage, initial/remaining vase life) from that input. `flowerHarvestReady` (`flower-contract.ts:130-142`) gates the cut on stage, remaining cuts and a catalog window, and `flowerCutWindowAllows` (113-122) is shared by whole-field and zoned paths.

The grade is fixed from persisted stand health; `persistedFlowerSaleGrade` reads only the lot's stamped/snapshot grade, and sale discounts come from `GRADE_DISCOUNTS` (florist_a 0, b 0.08, c 0.22, cull 0.65). A caller label cannot upgrade it.

## Warm-hold decay

`#advanceFlowerQuality` (153-209):

- `days` must be finite non-negative; 0 is a no-op.
- Holding defaults: with no cooler, 24 °C / 55% RH; with a cooler, the persisted temperature/humidity or 12 °C / 70%.
- `decayPerDay = (1 + temperaturePenalty + humidityPenalty) × spoilageFactor`, with temperature penalty clamped 0..3, humidity penalty 0..2 and spoilage 1..2.
- Remaining vase life decreases, turgor decreases, damage increases; grade index is only ever raised (worse): cull at zero vase life or 75% damage, at least index 2 below 35% vase life or 45% damage, at least index 1 below 65% or 25% damage.

A 7-day bunch held at 24 °C/55% decays at ~4.75/day and is cull within two Nights. Monotonicity holds for a valid starting grade.

## `SP-01` (Medium) A cull flower lot keeps ~95% of its book value

- File/symbol: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` flower branch (1232-1321); `scoring.ts#collectRawSums` inventory (805-812).
- Why: `targetLoss` is priced from the **per-night grade-index delta** (`max(0, after - before) × 0.01`, capped 0.05) and then `appliedLoss = max(targetLoss, previousLoss)` (1296-1304). One downgrade per Night therefore adds at most 1%, and a second downgrade adds nothing (target 1% equals the already-recorded 1%). A jump straight to cull adds at most 3-5%. `keep = (1 - appliedLoss)/(1 - previousLoss)` (1305) shrinks value by that amount only (1313), so after reaching `cull` the lot keeps >= 95% of book value. NAV sums `lot.valueCents` for every lot (`scoring.ts:805-812`), while the 65% cull discount is only applied at sale (`grade-discounts.ts:59-64`). Booked value survives physical decay exactly as the prompt warns.
- Exact fix: price cumulative loss from the grade ladder, not the nightly delta, e.g. `targetLoss = 1 - VALUE_RETENTION[grade]` using the same `GRADE_DISCOUNTS` table (florist_a 1, b 0.92, c 0.78, cull 0.35), and apply `keep = (1 - targetLoss)/(1 - previousLoss)` so repeated Nights converge to the cull retention. Regression: positive - holding a bunch warm across several Nights until `cull` reduces book value to 35% and NAV by the same amount; negative - a fresh `florist_a` lot is unchanged and a single downgrade a→b lands at 0.92.

## `SP-03` (Low) Sale grade prefers the stamped grade over a lower snapshot grade

- File/symbol: `#persistedFlowerSaleGrade` (240-255).
- Why: the stamped `lot.grade` wins over `storageQuality.flowerQuality.grade`. If the Night decay updated the snapshot but a later write failed to refresh the stamp (or a stamp from harvest is stale), the sale reads the better grade - the opposite of "a later relabel cannot upgrade it".
- Exact fix: take the worse of the two on the `FLOWER_GRADES` ladder (and still floor to cull when neither is valid). Regression: positive - `lot.grade = 'florist_a'` with snapshot `cull` sells as cull; negative - matching grades are unchanged.

## `SP-04` (Low) Unknown persisted grade is normalized to the best grade

- File/symbol: `#advanceFlowerQuality` (187-204).
- Why: `index = GRADE_ORDER.indexOf(input.quality.grade)`; an unknown grade becomes `index = 0` (`florist_a`) and, if no downgrade condition fires (fresh lot, cool hold), the function returns `florist_a`. An invalid snapshot is upgraded instead of failing closed.
- Exact fix: start an unknown grade at `GRADE_ORDER.length - 1` (cull) or throw a `TypeError`; the hub's `validFlowerQuality` already rejects invalid persisted grades, so throwing is safe.
- Regression: positive - a snapshot with grade `'zzz'` is cull or rejected; negative - a valid `florist_b` snapshot decays from b.

## `SP-05` (Low) Non-finite / negative penalty inputs propagate instead of failing

- File/symbol: `#flowerHarvestGrade` (67-74) and `#evaluateFlowerQuality` (91-119).
- Why: penalties use `?? 0` without a finite clamp. A `NaN` penalty makes `stress` `NaN`, so every threshold comparison is false and the grade silently becomes `cull` (fail-closed but opaque), while `evaluateFlowerQuality` clamps a `NaN` quality through `Math.max/min` (still `NaN`) and returns `NaN` turgor/damage/vase fields that are only rejected later by the state invariant. A negative `delayedDays` *raises* the score (subtracting a negative), which can upgrade a late cut.
- Exact fix: validate or clamp each penalty with `Number.isFinite` and `Math.max(0, ...)`, and reject a non-finite `cumulativeQuality` with `ToolInputError`/`RangeError` at the helper boundary.
- Regression: positive - `NaN` and negative penalties are rejected or clamped to zero and the result stays finite; negative - valid inputs produce the same grade as today.
