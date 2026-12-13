# Stage 3 — Live tick wiring

Question: confirm `updateDirtyChunks` calls `cellDelta` inline on dirty chunks and writes its values into moisture and the running-day channels.

## Source evidence

`updateDirtyChunks` (`src/farmbench/engine/spatial/grid-tick.ts`, private) is called by `applyGridTickToState` on every non-Night phase for a grid-enabled field. Inside the dirty-chunk/cell loops:

1. `const delta = cellDelta(entry.field.grid, chunkId, cellIndex, input.seed, input.clock.day, input.clock.phase, swath, input.windMs, cellDeltaOptions, undefined, undefined, centroidM, convectiveCell)` (`grid-tick.ts:721-733`).
2. `const cellInputs = cellWeatherInputs(input.dayPrecipMm / 4, input.dayTMinC, input.dayTMaxC, delta)` (`grid-tick.ts:736`).
3. `waterCellTick({ waterMm: moisture, precipMm: cellInputs.precipMm, et0Mm: etPotentialMm, ... })` and `layers.moistureMm[cellIndex] = water.waterMm` (`grid-tick.ts:752-762`).
4. `thermalQuality` from `cellInputs.tMaxC`, `gddTick` from `(cellInputs.tMinC + cellInputs.tMaxC)/2 - baseTempC` (`grid-tick.ts:769-784, 833-843`).
5. `layers.gddAccum[cellIndex] += gddTick` on the default path (`grid-tick.ts:846-851`).
6. `accumulateQualityTick(running, weight, { waterQuality, nutrientQuality, thermalQuality, pestQuality, physicalQuality, managementQuality, gddTick })` (`grid-tick.ts:871-880`), then the running sums and weights are written into `runningDayQ.*`, `tickWeight`, `tickWeightThermal`, `thermalUnweighted`, `thermalCount` (`grid-tick.ts:912-930`).

At Night, `closeNightChunks` closes those accumulators with `closeDayCell` and rolls them up.

## What is missing

- Only dirty chunks are visited. If no order is progressing and no weather change marks chunks, no cell gets a sample for that tick; `qDay` for untouched cells stays at its initial 1 (`layers.ts:129`).
- `runningDayQ` is a running sample, not exposed to the agent.

## Assessment

The wiring is real: the delta values are consumed, not merely computed. No probe was run.

Runtime behavior: **not re-probed**.
