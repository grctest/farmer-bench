# Stage 3 — Advancement

**Verdict: FAIL.** M/A/E ticks advance water, nutrient uptake and the six running-day accumulators; Night closes `qDay`. Thirteen of eighteen declared layer rasters are never written by any live system.

**Doc intent.** `lat.md/spatial-realism.md#Grid truth`: layers are "advanced on a fixed grid cadence in dirty chunks"; `lat.md/spatial-internals.md#Cell kernels` describes water/nutrient/quality kernels closing to `q_day` at Night.

**Source-verified chain.** `applyGridTickToState` (`src/farmbench/engine/spatial/grid-tick.ts:809-969`) is the live insertion (after scheduler, before livestock). For non-night phases it marks chunks dirty on work/precip/hail (`:911-919`) and calls `updateDirtyChunks` (`:930-946`). That function (`:519-669`):
- writes `layers.moistureMm` from `waterCellTick` (`:582-591`);
- reads N/P/K into `nutrientCellTick` with `demandX = totals.X / GRID_TICKS_PER_YEAR`, fixation/mineralization 0 (`:599-615`);
- reads `layers.compaction01` as a water modifier (`:589`) but never writes it;
- accumulates all six `runningDayQ` channels (`:633-654`) and weights (`:655-662`), then calls `markRollupDirty` (`:665-668`).
`closeNightChunks` (`:677-800`) calls `closeDayCell` per dirty cell (`:761-765`), zeroes the accumulators (`:766-775`), and rolls `qDay` via `qDayRollup` (`:788`). The `qWater…qManagement` layer rasters in `LAYER_NAMES` are **not** written at close; only the separate `qDay` array is. `ph`, `organicMatterPct`, `emergence01`, `gddAccum`, `sprayDeposit`, `weedSeedbank01`, `damage01` have no live writer. `sprayDepositCell` is advisory-only (doc: `lat.md/spatial-internals.md#Cell kernels`).

**Runtime-probed.** Fresh `allocFieldGrid` plus `ensureFieldGrid` shows `qWaterAllZero: true`. No 365-day dispatcher probe was possible (bun absent); the "stays at seed value" conclusion is source-verified from the absence of live writers.

**Agent impact.** The documented full-channel inventory is largely cosmetic. Four of six running-day channels are literal neutral constants (`waterQuality: 1`, `thermalQuality: 1`, `pestQuality: 1`, `managementQuality: 1` at `:634-640`); only nutrient (crop demand) and physical (hail) can vary. An agent sees quality change only through `qDay`, never per-channel.

**Fix.** Write the six closed quality channels into `layers.qWater…qManagement` at Night (or into a documented per-channel result), and route spray/pest/thermal/damage systems into their named rasters; mark genuinely deferred layers as reserved rather than "tracked".
