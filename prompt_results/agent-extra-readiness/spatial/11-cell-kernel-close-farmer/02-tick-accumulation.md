# Stage 2 — Tick accumulation

M/A/E ticks feed all six channels and the thermal fallback arrays per cell. `[SOURCE]`

## Source

`src/farmbench/engine/spatial/kernels.ts#accumulateQualityTick` (ending `:261`) adds plain samples for water, nutrient, pest, physical and management; `weight['plain'] += 1`, `weight['thermal'] += max(0, gddTick)`, `weight['thermalCount'] += 1`. The unweighted thermal sum (`running.thermalUnweighted`) and its count are stored on `GridFieldEntry` (`grid-tick.ts:141-142,660-663`), not in the frozen `FieldGrid` shape. `[SOURCE]`

`updateDirtyChunks:519-669` calls the accumulator for dirty cells and ends with `markRollupDirty(input.world?.rollupCache ?? globalRollupCache, 'grid-tick:${fieldId}')` (`:665-668`). `[SOURCE]`

## Verdict

PASS — all six channels plus unweighted thermal arrays are accumulated per dirty cell on M/A/E ticks; `grid-tick-wiring.test.ts` passed 17/17. `[RUNTIME][ARTIFACT]`
