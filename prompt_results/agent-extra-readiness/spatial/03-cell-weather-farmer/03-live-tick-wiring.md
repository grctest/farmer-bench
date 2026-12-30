# 03 — Live tick wiring

Confirm `updateDirtyChunks` calls `cellDelta` inline on dirty chunks and writes its values into moisture and the running-day channels.

## Live caller chain (source-verified)

1. `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `applyGridTickToState` at the tail of the Agronomy slot (`agronomy.ts:2467`), gated by `gridTickEnabled` (`grid-tick.ts:612` — requires a field with both `gridRef` and `zones`).
2. `grid-tick.ts#applyGridTickToState` runs `runCellKernels()` once per phase, including Night (`:1719`) and M/A/E (`:1843`), which calls `updateDirtyChunks`.
3. `updateDirtyChunks` (`grid-tick.ts:900`–`:1260`) loops `dirtyChunks × cellsOfChunk` and on every cell:
   - calls `cellDelta(entry.field.grid, chunkId, cellIndex, seed, day, phase, swath, windMs, cellDeltaOptions, …, centroidM, convectiveCell)` at `:1009`;
   - calls `cellWeatherInputs(input.dayPrecipMm / 4, dayTMinC, dayTMaxC, delta)` at `:1024`;
   - writes `layers.moistureMm[cellIndex] = water.waterMm` at `:1055` from `waterCellTick({ precipMm: cellInputs.precipMm, … })` (`:1046`);
   - accumulates `running.*` into `entry.field.runningDayQ.{water,nutrient,thermal,pest,physical,management}` (`:1207`–`:1216`) and the thermal/GDD weights (`:1220`–`:1226`).
4. At Night, `closeNightChunks` (`:1333`) converts `runningDayQ` into per-cell `qDay` via `closeDayCell` (`:1440`), rolls up `qDayByZone` (`:1489`), and writes `state.gridQuality.fields[fieldId]` (`:1741`).

The swath is built once per field/tick at `:947` (`hailSwathForDay(seed, fieldId, day, hailActive ? 1 : 0, windDirectionDeg, locationM)`) and passed into every cell's `cellDelta`.

## Probe 3 result (live dispatcher run)

`probes/probe-03-live-tick-wiring.seed1.ts` (`.out`): seed 1, corn planted on F-001 through the public tools, then the live agronomy tick advanced day 177 and wet day 178.

| Observation | Value |
|---|---|
| Wet day 178 weather | `precipMm: 25.9`, `isWetDay: true`, `windMs: 10`, `windDirectionDeg: 123`, `convectiveCellIntensity: 0.958` |
| Dirty chunks at Night 178 | 52 dirty → 52 closed, 161,800 cells closed |
| Per-cell `moistureMm` (row 100, cols 0…199) | 178.56, 179.39, 179.68, 179.95, 180.33, 181.34, 181.42, 181.59 — per-cell divergence is written into the raster |
| `qDay` after Night 178 | one unique value across all 161,800 cells (`0.9465485`); channels: water 1, nutrient 1, thermal 1, pest 0.693, physical 1, management 1 |
| `qDayByZone` | `Z-01: 0.946549`, `Z-02: 0.946549` |
| `nutrientQByZone` (stats) | `Z-01: 1`, `Z-02: 1` |
| `GridDayCloseReceipt.channels` | single field-level mean per channel; `sampledCells` are the only per-cell receipts |

## Verdict

- **Live wiring — works.** `cellDelta` is called inline in the tick and its precipitation factor demonstrably reaches `moistureMm` with per-cell variation; all six running-day channels are accumulated and closed into `qDay` by `closeDayChunks` → `closeDayCell`.
- **Weak signal — the per-cell moisture divergence does not change `qDay` on a wet day** because `waterQuality = et / etPotential` (`grid-tick.ts:1059`) stays 1 until evapotranspiration is water-limited, and all other channels are field-constant. `qDayUniqueCellValues: 1` on day 178 (probe 3).
- **Rollup collapse.** Zone strips are full-width rows (`zoneStripsForField`, `grid-tick.ts:638`) while weather varies predominantly by column, so every zone receives the same column sample and `qDayByZone` is identical for Z-01 and Z-02.

## Fixes

1. Add a per-cell stress surface that actually debits `waterQuality` on water-limited cells *and* on consistently wet cells (waterlogging) instead of `et/etPotential` alone, so per-cell precipitation divergence becomes observable in `qDay`.
2. When rolling up `qDayByZone`, preserve column weighting only if zones are column strips; otherwise document that zone rollups are column means and cannot distinguish a band that crosses every zone.

