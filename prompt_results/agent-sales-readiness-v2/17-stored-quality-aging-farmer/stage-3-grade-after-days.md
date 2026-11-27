# Stage 3 — Grade after days

The suspected seam — a computed regrade that never reaches the sellable lot — is half fixed in current source: `grainGradeAfterStorageDays` is called inside the nightly mutator, which writes `grade` onto the lot. The remaining problem is reachability: no ordinary grain lot ever enters that mutator with a storage record.

## What works

- `grainGradeAfterStorageDays(grade, days)` (`crop-quality.ts:845-858`) is a bounded ladder: US No. 1 → US No. 2 at 60 days, US No. 3 at 120, sample at 240; US No. 2 → US No. 3 at 120, sample at 240; US No. 3 → sample at 180; unknown grades (e.g. `malting`, `artisan`) are unchanged. v1's one-step-per-night collapse is gone.
- Its live caller is `advanceStoredCropQuality` at `crop-quality.ts:445`, which writes the returned grade onto the lot at `:448` and updates `storageLossPct` at `:451`. Root-weight lots use `regradedRootGrade` instead (`:442-444`). [[lat.md/crops#Crop quality and rotation memory]]
- Tests pin the ladder at `tests/unit/engine/v3-w1c-fixes.test.ts:390-392`, including that an unrecognised grade stays put.

## What is broken or missing for an AI agent

- **The ladder is unreachable for grain** because `advanceStoredCropQuality` early-returns when `quality.storability`, `storedYearIndex` or `storedDay` is absent (`:414-420`), and grain harvests never write those fields (stage 2, F-01).
- The ladder is also inconsistent with the malting grade: `malting` is not in the ladder, so even if a barley lot were given a storage record, its grade would never age out of the premium band.
- No pre-sale preview exposes `grainGradeAfterStorageDays` to the agent, so the regrade cannot be planned around even where it works.

## How to fix

Write grain storage records at bin entry; add `malting → feed` (or `sample`) transitions for aged malt; surface a `projectedGradeAfterNDays` preview in `StorageObservation`.

## Evidence

- `src/farmbench/engine/crop-quality.ts:410-454,845-858`; `tests/unit/engine/v3-w1c-fixes.test.ts:390-392`; `crop-completion.ts:1115-1128` (grade precedence at harvest).
- Caller chain: `agronomy.ts:1265 → advanceStoredCropQuality → grainGradeAfterStorageDays → lot.grade → settledLotPriceCents`.
- Probe unavailable (F-07). [[lat.md/enterprise-economics#Chains and sale paths]]
