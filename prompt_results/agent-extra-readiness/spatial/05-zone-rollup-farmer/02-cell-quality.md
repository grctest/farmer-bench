# Stage 2 — Cell quality

Question: does `qDayForCell` produce a bounded, GDD-weighted quality value for each cell?

## Source-verified formula

`src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1164-1190` takes six channel values (`water`, `nutrient`, `thermal`, `pest`, `physical`, `management`) and optional sensitivities. It defaults each weight to 1/6, throws `RangeError` unless weights sum to 1 within 1e-6, clamps each channel to [0,1] and computes the geometric blend `Π Qc^weight`, finally clamping to [0,1]. `DEFAULT_SENSITIVITIES` from `kernels.ts` is passed by the live close (`grid-tick.ts:761-765`).

Caller chain: `qDayForCell ← kernels.ts#closeDayCell ← grid-tick.ts#closeNightChunks:761 ← applyGridTickToState:861 ← agronomy slot ← runTick` (Night only).

## Runtime probe [runtime-probed]

`pure.ts`: all six channels at 1 → `1`; nutrient channel at 0.3 with the rest at 1 → `0.818188823000027` (geometric blend, so one failed channel drags quality down without zeroing it). `state2.ts`: 1 m cropped field Night close wrote `qDayByZone {Z-01: 1}` and `gridQualityFactorFor = 1`.

## Verdict

**Works [source-verified + runtime-probed].** Bounded, GDD-weighted (via the thermal channel's accumulator weight), and a genuine input to the rollup in a live Night tick.

## Fix

No logic change. Add a test asserting the sensitivities-sum guard and that a single low channel lowers but does not zero `qDay`.
