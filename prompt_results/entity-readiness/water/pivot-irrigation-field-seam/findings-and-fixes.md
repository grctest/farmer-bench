# Findings and fixes — pivot × water-right × field seam

Re-derived from commit `04d291f4c`.

## SEAM-01 — Medium [source-verified] — feasibility gate can commit normalized water state

- Where: `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` calls `#ensureFieldWater`, which normalizes and may create a default right/well; `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` is the shared order gate.
- Why: a gate should not mutate; a rejected order can still leave new water state behind.
- Fix: add a pure `resolveFieldWater(..., {create: false})` for checks and create only in the completing action.
- Positive regression: a rejected irrigation leaves `state.water` byte-identical.
- Negative regression: a successful pass still creates/updates the right and well once.

## SEAM-02 — Medium [source-verified] — settlement does not re-check the right's acreage

- Where: `#applyIrrigateCompletion` (water-rights.ts:1649).
- Why: a queued pass can settle after the right or field acres changed, delivering water beyond the permitted acreage.
- Fix: re-run the acreage/limit check inside completion and fail with a specific code.
- Positive regression: shrinking the right between order and completion rejects settlement with no cash posted.
- Negative regression: an unchanged right settles normally.

## SEAM-03 — Medium [source-verified] — the pivot has no NAV value

- Where: `scoring.ts#computeNav` has no pivot/machine value for the field pivot improvement; service cost is cash-only.
- Why: servicing an asset lowers cash and raises no asset, so net worth falls for an improvement.
- Fix: persist a pivot improvement value (cost × condition) in NAV or amortise it.
- Positive regression: service keeps NAV flat (cash −6,000, asset +6,000).
- Negative regression: a second service at 100% uniformity is refused and posts nothing.

## Low notes

- WF-01: an `acres` argument on some water tools is a no-op because the right uses `field.acres`; schema drift only.

## Verified present

`servicePivot` machine gate and gain, `pivotUniformityFactor`, the read-only budget view, zone settlement, the single settlement writer and the failed-pass completion path. No fixed-seed economics evidence.
