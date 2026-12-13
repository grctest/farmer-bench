# Stage 4 — Thermal and hail

Question: confirm the temp delta feeds the GDD/thermal quality and the swath value debits physical quality.

## Temperature delta

- `cellWeatherInputs` adds `delta.tempDeltaC` to both `tMinC` and `tMaxC`, rounded to 0.1 (`weather-field.ts#cellWeatherInputs`).
- GDD per tick uses the midpoint of those adjusted temperatures minus `baseTempC`, divided by 4 (`grid-tick.ts:833-843`), and is accumulated into `layers.gddAccum`.
- Thermal quality uses `heatStressFactor(cellInputs.tMaxC, upperTempC)` and `frostStressFactor(soilTempC, 0)` (`grid-tick.ts:769-777`). The heat term is per-cell; the frost term uses the field-level `field.soil.temperatureC`, not the cell temperature.
- Thermal weight is GDD-weighted (`accumulateQualityTick`), with an unweighted fallback for zero-GDD days (`closeDayCell`).

## Hail

- `hailSwath01` is computed from the swath centre/half-width and the cell's column fraction (`weather-field.ts:310-320`), with the optional microclimate hail-risk multiplier.
- `physicalQuality = clampQuality((1 - 0.5 * delta.hailSwath01) * (1 - damage01))` (`grid-tick.ts:868-870`). This is a real per-cell debit to a channel that closes into `q_day`.

## What is missing

- The frost half of thermal quality is not per-cell; a frost pocket offset only enters through `tempDeltaC` and then only the max/min used for GDD and heat stress, not the frost check.
- There is no agent-facing readout of GDD or hail per cell.

## Assessment

The temperature delta and hail swath do reach quality channels. The frost check is the odd one out.

Runtime behavior: **not re-probed**.
