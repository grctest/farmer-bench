# Stage 4 — Thermal and hail

Question: does the temp delta feed the GDD/thermal quality, and does the swath value debit physical quality?

## What works

- **source-verified** `cellWeatherInputs` adds `delta.tempDeltaC` to both tMin and tMax
  (weather-field.ts:339-343); `gddTick` is derived from the cell's tMin/tMax and base temp
  (`grid-tick.ts:1045-1055`) and accumulated into `gddAccum`; `thermalQuality` uses
  `heatStressFactor(tMaxC)` and `frostStressFactor(soilTempC)` (:1011-1021).
- **source-verified** `physicalQuality` multiplies `(1 - 0.5*hailSwath01) * (1 - damage01)`
  (`grid-tick.ts:1098-1102`), so the swath debits physical quality.
- **source-verified** the thermal channel falls back to the unweighted mean when no GDD is
  available (`kernels.ts#thermalFallbackUsed`), so zero-GDD days do not zero quality silently.

## Gaps

- Thermal quality is computed from soil temperature but the GDD accumulators use air tMin/tMax; the two thermal signals are not reconciled, so a cell can be warm for GDD and stressed for soil temp at once.

## Fix

- Document or reconcile the two thermal authorities (soil-temperature stress vs air-temperature GDD).
