# Stage 2 — Cell quality

Question: verify `qDayForCell` produces a bounded, GDD-weighted quality value for each cell.

## Source evidence

`qDayForCell` (`src/farmbench/engine/spatial-nutrients-spray-health.ts:1164-1190`):

- Takes six accumulator channels (`water`, `nutrient`, `thermal`, `pest`, `physical`, `management`).
- Resolves weights from the optional sensitivities map, defaulting to `1/6` each.
- Throws `RangeError('sensitivities must sum to 1')` when the total is more than 1e-6 off 1.
- Blends geometrically: `Π clamp(value)^weight`, clamped to `[0,1]`.

It does **not** do GDD weighting itself. The GDD weighting lives in `accumulateQualityTick` (thermal channel weighted by `gddTick`, `src/farmbench/engine/spatial/kernels.ts#accumulateQualityTick`) and in `closeDayCell` (divides by the accumulated weights, with a zero-GDD unweighted fallback).

## What is broken

- `qDayForCell` has **no live caller**. A workspace grep finds only its definition. The live Night close is `closeDayCell` (`kernels.ts#closeDayCell`) from `closeNightChunks` (`grid-tick.ts:1040-1055`). The documented per-cell close and the executed one are separate implementations of the same formula, which can drift.

## Assessment

The helper is bounded and correct on its own terms, but it is not the live input to the rollup, and it is not GDD-weighted by itself. `closeDayCell` is.

Runtime behavior: **not re-probed**.
