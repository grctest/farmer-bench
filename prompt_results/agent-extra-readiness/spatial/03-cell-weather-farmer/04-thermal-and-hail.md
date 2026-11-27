# Stage 4 — Thermal and hail

Question: does the temp delta feed GDD/thermal quality and does the swath debit physical quality?

## Source-verified

`grid-tick.ts:616-622` computes `gddTick = max(0, ((cellInputs.tMinC + cellInputs.tMaxC)/2 - baseTempC) / 4)`. `cellInputs` comes from `cellWeatherInputs(..., delta)` (`weather-field.ts:156-171`), which adds `delta.tempDeltaC` to both daily min and max, so the seeded per-cell temperature reaches thermal accumulation. `accumulateQualityTick` at `grid-tick.ts:633-641` receives `gddTick` and `physicalQuality = max(0, 1 - 0.5 * delta.hailSwath01)` (`:638`); `closeDayCell` (`:761-765`) closes `qDay` from the six weighted channels (`kernels.ts#closeDayCell`).

## Runtime probe [runtime-probed]

`pure.ts`: `cellInputs = {precipMm: 9.78, tMinC: 9.7, tMaxC: 19.7}` for day-level `(10, 10, 20)` plus `tempDeltaC -0.3077`. `state.ts` enumerated an active swath: columns 11–15 carried `hailSwath01` 0.219/0.485/0.567/0.301/0.036, which at the published formula gives physical-quality factors 0.891/0.758/0.717/0.850/0.982 for those cells.

## Verdict

**Works [source-verified + runtime-probed].** Temperature and hail deltas are consumed by thermal and physical channels, and both feed the nightly `qDay`. The remaining gap is that the resulting `qDay` is not observable through tools (F2).

## Fix

Expose `qDay`, `qDayByZone` and `nutrientQByZone` in `get_grid_status` and `buildObservation`; add a seeded test asserting a hailed cell's physical channel is lower than an unbated neighbour's.
