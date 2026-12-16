# Stage 2 — Cell quality

Question: does `qDayForCell` produce a bounded, GDD-weighted quality value for each cell?

## What works

- **source-verified** `qDayForCell` (spatial-nutrients-spray-health.ts:1169-1195) clamps each of
  the six channels to [0,1], raises it to its sensitivity weight (default 1/6 each), multiplies
  them, and clamps the result to [0,1] - a bounded geometric blend where one failed channel
  drives quality toward zero.
- **source-verified** it validates that the sensitivities sum to 1 (RangeError otherwise).
- **committed-artifact** `tests/unit/engine/p1-spatial-realism.test.ts:277-297` asserts it
  matches the canonical `closeDayCell` product when the same sensitivities are passed.

## Gaps

- **No live caller.** `qDayForCell` is referenced only by tests; the live close is
  `spatial/kernels.ts#closeDayCell` (`grid-tick.ts:1372`).
- **Divergent default weighting.** `qDayForCell` defaults to equal 1/6 weights, while
  `closeDayCell` receives `DEFAULT_SENSITIVITIES` (water .25, nutrient .2, thermal .2, pest .15,
  physical .1, management .1; kernels.ts:290-298). Called without sensitivities, the two disagree.

## Fix

- Re-export `DEFAULT_SENSITIVITIES` as the default in `qDayForCell`, or delete the duplicate helper and test `closeDayCell` directly.
