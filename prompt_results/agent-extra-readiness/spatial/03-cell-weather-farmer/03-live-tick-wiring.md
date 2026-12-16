# Stage 3 — Live tick wiring

Question: does `updateDirtyChunks` call `cellDelta` inline on dirty chunks and write its values into moisture and the running-day channels?

## What works

- **source-verified** `spatial/grid-tick.ts#updateDirtyChunks` loops dirty chunks and cells, calls
  `cellDelta(...)` at :948 with the live options (:869-880), then `cellWeatherInputs(...)` at
  :963, and feeds the result into `waterCellTick` (moisture) and the thermal/quality accumulation
  (:990-1170).
- **source-verified** the written layers are `moistureMm` (:1003), `gddAccum` (:1061-1064), and
  the `runningDayQ` channels plus `tickWeight`/`tickWeightThermal`/thermal sums
  (:1145-1168).
- **source-verified** the reserved-kernel path consumes the same delta (`driftRetention` at :1131).

## Gaps

None found: the delta is computed inline and written, not merely computed.

## Fix

None.
