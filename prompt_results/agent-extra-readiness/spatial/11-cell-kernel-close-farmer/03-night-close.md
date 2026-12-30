# Stage 3 — Night close

**Question:** trace a real `end_phase`; does the kernel write `q_day` for every dirty cropped cell exactly once?

## What the docs promise

- `lat.md/spatial-internals.md#Cell kernels`: at Night the grid tick closes the day as `q_day = prod Q_c^s_c`, with a zero-GDD fallback and neutral 1 for a cell with no samples.
- `lat.md/simulation.md#Phase clock`: Night is non-interactive (0 rounds) and is the settlement close.

## What the code does (source-verified)

1. **Reachability.** `end_phase` → `advanceInteractivePhase` (`src/farmbench/runner/phase-advance.ts:229`) runs an evening tick, then (because Night has no interactive rounds) a second `advanceSessionPhase` for the Night tick. `runTick` → `createAgronomySystem().run` → `applyGridTickToState(withInventory, seed, context.completedClock, {world})` (`agronomy.ts:2467`).
2. **Night branch.** `applyGridTickToState` (`grid-tick.ts:1577`) enters `if (clock.phase === 'night')` at `grid-tick.ts:1700`:
   - drains zone-commit deltas, then runs the Night kernel slice (`runCellKernels()` at `grid-tick.ts:1719`) so all four slices apply;
   - if `isCroppedField(field)` (`grid-tick.ts:1720`), calls `closeNightChunks(...)` (`grid-tick.ts:1722`);
   - sets `entry.lastNightClosed = { yearIndex, day }` (`1735`), `entry.lastDayClose` (`1736`), refreshes the archive checksum, and writes `qualityFields[field.id]` (`1741`) into `state.gridQuality`.
   - For a fallow field (`else` branch `1750+`): zeroes accumulators, `clearAll()`s dirty bits, deletes `qualityFields[field.id]`, and does **not** set `lastNightClosed`.
3. **The kernel close.** `closeNightChunks` (`grid-tick.ts:1333`) iterates `entry.dirty.dirtyList()`; for each cell in each dirty chunk:
   - pulls `runningDayQ.*`, `tickWeight`, `tickWeightThermal` and `thermalCount` (`1426-1436`),
   - skips cells with no samples (`1439`: keeps the last `q_day`),
   - computes `qDay = closeDayCell(runningWater, runningWeight, DEFAULT_SENSITIVITIES)` (`1440-1444`),
   - writes `entry.field.qDay[cellIndex] = qDay` (`1445`),
   - zeroes all six accumulators + tick weights + thermal fallback arrays (`1467-1476`),
   - clears the chunk's dirty bit (`1478`).
   - Then rolls the closed `q_day` raster into `qDayByZone` via `qDayRollup` (`1489`) and acres-weights the field mean.
4. **Exactly once.** Each dirty chunk id appears once in `dirtyList()`, the close iterates each chunk's cells once, and `entry.dirty.clear(chunkId)` runs at the end of the chunk. Zone-commit chunks re-marked after the close (`touchedChunks`) are intentionally left for the next day.

## Runtime evidence

- Probe P2 (frozen March, 64×64, cropped field): `lastNightClosed = {0, 75}`, `dayClose.cellsClosed = 4096`, `statsNight.dirtyBefore = 1`, `dirtyClosed = 1`, `qDayByZone = {Z-01: 1}`, `gridQuality.fields['F-ZGDD']` written, `dirtyAfterClose = 0`.
- Probe P3 (`--seed 1` public loop, fallow day 1): after the cascaded night tick, `lod.phase = "night"`, `dirtyClosed = 0`, `lastNightClosed = null` — the fallow branch ran as designed (no close, dirty cleared).
- Probe P4: `§B/B2 Night close: dirty chunks only, equals full close` passes; `fallow fields skip the close and age out dirty bits` passes.

## Status

- Evidence class: `source-verified` + `runtime-probed`.
- **Works:** the live Night close writes `q_day` for every sampled cell of every dirty chunk on a cropped field, exactly once per chunk, and records `lastNightClosed` plus the `gridQuality` rollup.
- **Gaps (observability):** `lastNightClosed` is never set for a fallow field, and the day-close receipt is not exposed by any tool (F-03). The wiring suite's 1-zone assertion fails on a stale fixture (F-05), not on the close itself.

**Fix:** none required in the close arithmetic; expose `lastDayClose` in `get_grid_status` and repair the stale fixtures.
