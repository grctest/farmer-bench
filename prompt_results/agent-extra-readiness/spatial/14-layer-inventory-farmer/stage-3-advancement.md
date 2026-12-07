# Stage 3 - Advancement

Do M/A/E ticks update all running-day quality channels and weights per cell?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | internal |
| Registration/availability | dirty chunks only |
| Handler | `accumulateQualityTick` (`grid-tick.ts:798`) |
| Engine mutation | writes `runningDayQ.*`, `tickWeight`, `tickWeightThermal`, thermal sums |
| Scheduler/Night caller | M/A/E via `applyGridTickToState`; Night via `closeNightChunks` |
| Persisted state/invariants | accumulators zeroed at Night |
| Observation/alert | `fieldQDay`, `qDayByZone` stats |
| Ledger/NAV | qDay feeds `gridQualityFactorFor` and `zoneCropValues` |
| Source symbol | `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks` (line 573), `#closeNightChunks` (line 885) |
| Evidence class | source-verified |

## Trace

For each dirty cell the tick computes water/nutrient/thermal/pest/physical/management samples and calls `accumulateQualityTick`, which adds to all six `runningDayQ` channels plus plain/thermal weights (`grid-tick.ts:798-806`). At Night `closeDayCell` computes `qDay = prod Q_c^s_c`, and all six accumulators, weights and thermal arrays are zeroed (`grid-tick.ts:969-984`). The six `q*` **rasters** are only written when the reserved-kernel seam is enabled (`grid-tick.ts:862-876`); the accumulators that actually drive `qDay` are always advanced.

Result: **functional** for accumulators; reserved `q*` rasters inactive by default (LI-2, documented).
