# Findings and fixes — overtime-and-fatigue farmer

Source-verified; none runtime-probed.

## O-1 (Low) — night-work exposure and recovery are not surfaced as a single ledger

- **Where:** `nightFatigueAfterRecovery` and the Night labour pass
  (`src/farmbench/engine/labor-system.ts:740`).
- **What:** the 12-point recovery is applied and night-work exposure is charged separately,
  but the worker seam keeps only the resulting fatigue. An agent cannot see how much of the
  change was recovery versus exposure, so it cannot tell whether a hand is net recovering.
- **Fix:** persist `lastNightFatigueDelta = { recovered, nightExposure }` on the worker seam
  and publish it in `get_labor_status`/`readiness`.
- **Why it matters:** fatigue gating is central to this test, and the input is currently opaque.

## O-2 (Low) — `settleWorkerPay` accepts a caller-supplied withholding amount

- **Where:** `settleWorkerPay` (`src/farmbench/engine/labor.ts:391`), parameter
  `failedCriticalPayCents`.
- **What:** the review-state branch is state-derived, but a caller can also pass an arbitrary withholding amount. The tool layer is the only caller and derives it, but the engine signature allows an unrelated number to hold wages.
- **Fix:** replace the number with a review id or drop the parameter, deriving the withheld amount from the persisted review record.

## Confirmed-strong behaviours

- Fatigue gain, cap, Night recovery and the 90-point availability cutoff are real and shared.
- The 1.5× daily shift cap spans chores and scheduled work through one hours ledger.
- `verify_task` is the sole review writer; failed or unreviewed critical work withholds pay with a release path.
- Onboarding ramp lowers effective hours for the full persisted window.
- Capacity holds back overhead reserve and refuses exhausted hands.
