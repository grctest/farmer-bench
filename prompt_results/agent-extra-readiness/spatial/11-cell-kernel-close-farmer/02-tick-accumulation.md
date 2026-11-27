# 2 — Tick accumulation

M/A/E ticks feed all six quality channels and the unweighted thermal arrays used by the zero-GDD fallback.

- `[SOURCE]` `src/farmbench/engine/spatial/kernels.ts#accumulateQualityTick:240-261` adds clamped samples to `water`, `nutrient`, `thermal` (GDD-weighted), `thermalUnweighted`, `pest`, `physical`, `management`, and increments `weight.plain`, `weight.thermal`, `weight.thermalCount`. The zero-GDD note at `:234-238` explains why the unweighted pair is required.
- `[SOURCE]` Live caller: `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:519-669` sets `running`/`weight` scratch to zero (`:630-632`), calls `accumulateQualityTick` with `waterQuality:1`, `nutrientQuality` from `nutrientCellTick`, `thermalQuality:1`, `pestQuality:1`, `physicalQuality: max(0,1-0.5*hailSwath01)`, `managementQuality:1`, `gddTick` (`:633-641`), then writes all six channels plus `tickWeight`, `tickWeightThermal`, `thermalUnweighted`, `thermalCount` per cell (`:642-662`). It ends with `markRollupDirty` on the world's cache (`:665-668`).
- `[PROBE]` Fresh grids allocate `thermalUnweighted`/`thermalCount` Float32Arrays (`ensureFieldGrid:432-433`); snapshot records include them (18 keys, probe from prompt 08). No M/A/E channel values were asserted by a direct probe in this audit — this stage is source-verified.

**Works:** all channels and fallback arrays are accumulated per dirty chunk. **Broken for an agent:** accumulator values are not readable from any tool. **Fix:** expose per-zone accumulator means via `get_grid_status` for debugging and agent decisions.
