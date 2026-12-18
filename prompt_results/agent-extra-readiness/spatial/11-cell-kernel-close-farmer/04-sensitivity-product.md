# Stage 4 — Sensitivity product

**Question:** is `q_day` the product of channel means raised to the default sensitivities, not an
arithmetic blend?

Design anchor: `lat.md/spatial-internals.md#Cell kernels` — "`q_day = prod Q_c^s_c` using
`DEFAULT_SENSITIVITIES` (which sum to one)".

## What works (source-verified)

- `src/farmbench/engine/spatial/kernels.ts#closeDayCell` (`:290-321`) validates that the passed
  sensitivities sum to 1 within 1e-6 (`:307-313`) and computes
  `qDay *= clampQuality(mean) ** sensitivity` over the six channels `water, nutrient, thermal,
  pest, physical, management` (`:299-319`). This is a geometric product, not a weighted sum.
- `src/farmbench/engine/spatial/kernels.ts#DEFAULT_SENSITIVITIES` (`:324-331`) is
  `water 0.25, nutrient 0.2, thermal 0.2, pest 0.15, physical 0.1, management 0.1` — sum exactly
  1.0.
- The live caller passes them explicitly: `grid-tick.ts#closeNightChunks:1433-1437` calls
  `closeDayCell(runningWater, runningWeight, DEFAULT_SENSITIVITIES)`. No other Night writer exists.
- `qualityChannelMean` (`:265-279`) supplies each `Q_c` from the running sums/weights (thermal
  fallback covered in stage 5). A cell with no samples returns neutral 1 from `closeDayCell`
  (`:295-297`).
- Committed-artifact cross-check: `tests/unit/engine/p1-spatial-realism.test.ts:277-297` asserts
  `qDayForCell(acc, sensitivities)` matches `closeDayCell` when given the **same** sensitivities —
  read, not executed.

## What is broken or missing

- **F3 [Medium] — the diagnostic twin disagrees by default.** 
  `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell` (`:1169-1195`) defaults every
  omitted sensitivity to `1 / keys.length` = **1/6** (`:1181`). Its only callers are unit tests
  (`tests/unit/engine/spatial-nutrients-spray-health.test.ts:34,435,518` and
  `p1-spatial-realism.test.ts:51,277-296`); source-wide grep finds **no live caller**. An agent or
  future settlement path that calls it with no weights gets a different q_day from the live close.
  This is a published helper with no live caller and a divergent default — exactly the seam the
  prompt flags.
- No runtime sensitivity probe re-run (operator constraint).

## Fix

- `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell`: import
  `DEFAULT_SENSITIVITIES` from `./spatial/kernels.ts`, use it as the default, and delegate to
  `closeDayCell` (after adapting the accumulator shape), so "the product contract" has one
  authority. Alternatively delete the helper and update the two tests to call `closeDayCell`
  directly. Either way, remove the equal-weight default.

**Evidence:** source-verified (`kernels.ts#closeDayCell`, `DEFAULT_SENSITIVITIES`,
`grid-tick.ts#closeNightChunks`) + committed-artifact tests.
