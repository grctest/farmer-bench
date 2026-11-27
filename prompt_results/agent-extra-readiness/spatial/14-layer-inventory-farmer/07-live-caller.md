# Stage 7 — Live caller

## Question

Find live callers of the layer inventory; are any layers declared but never advanced or read?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth` (line 17) names `[[src/farmbench/engine/spatial/layers.ts#LAYER_NAMES]]`, `#QUALITY_CHANNELS`, `#allocFieldGrid`, `#applyGridTickToState`, `#GridWorld`, `#createGridWorld`, and `#encodeFieldDelta`. `lat.md/spatial-internals.md` names cell kernels, LOD helpers, delta codecs and coverage masks. A published helper with no caller is a defect per the prompt.

## What works

- `LAYER_NAMES` and `QUALITY_CHANNELS` are live: consumed by `allocFieldGrid` (`layers.ts:106-118`), `readCell`/`gridMemoryBytes` (`layers.ts:170,285-288`), `snapshotGrid`/`restoreGrid` (`io.ts:46-51,101-118`), `benchNightClose` (`io.ts:185`), and `grid-tick.ts` (`118-119,329-332,364-365`). `FieldGrid`/`allocFieldGrid` reach the dispatcher via `ensureFieldGrid` → `createAgronomySystem` → `runTick` → `endPhase`/`advanceSessionPhase` → `invokeTool('end_phase')`.
- `GridWorld`/`createGridWorld` are live: `createSession` (`dispatcher.ts:382`) builds one per session, passes it into `createStandardSystems` (`dispatcher.ts:405`), and into tool context (`dispatcher.ts:1316`). `snapshotSessionGrid` iterates `session.gridWorld.store` (`session-commit.ts:25`).
- `zoneMean`/`fieldRollup` are live through `cachedZoneMean` (`parallel/rollup-cache.ts:126,149`), which `get_grid_status`'s `liveGridSummary` calls (`observability.ts:433-439`). `decideLOD`, `estimateGridMB`, `createRollupCache`, `markRollupDirty`, `qDayRollup`, `planGridShards`/`planHerdShards`, `nightCloseSync`/`nightCloseShardedInline`, `rasterizePasses`/`workedFraction`, `computeDirtyChunks`/`encodeDelta`/`decodeDelta` all have production callers in `src/` or `scripts/bench/`.

## What is broken or missing for an AI agent

- **Six declared layers have no writer at all.** `qWater`, `qNutrient`, `qThermal`, `qPest`, `qPhysical`, `qManagement` are read only by `hashCells`/snapshot loops; a repo-wide grep for `layers.q*` found no writes. Probe B confirmed all six at 0 after 1460 ticks.
- **Ten soil layers are read but never written by the tick.** `phosphorusKgHa`, `potassiumKgHa` are read for `nutrientCellTick` (`grid-tick.ts:463-477`) but not decremented by `uptakeN/P/K`; `ph`, `organicMatterPct`, `compaction01`, `emergence01`, `gddAccum`, `sprayDeposit`, `weedSeedbank01`, `damage01` are neither read nor written. Only `moistureMm` is written (`grid-tick.ts:455`).
- **Published helpers with no production caller.** The repository's own `scripts/unused-exports-baseline.json:161-170` lists `fullCoverPasses`, `gridMemoryMBForEstimate`, `benchNightClose`, `headlandMask`, `workedMean`, `clampQuality`, `sprayDepositCell`, `readCell`, `resampleLayer`. Additionally `enforceLOD` (`lod.ts:69`) is called only by `tests/unit/parallel-rollup-cache.test.ts`, and `encodeFieldDelta`/`decodeFieldDelta` (`grid-tick.ts:1000-1069`) are called only from `tests/unit/engine/grid-tick-wiring.test.ts` despite `lat.md/spatial-realism.md#Grid truth:17` advertising `encodeFieldDelta` as the field-level delta codec "for replay". `lastGridTickStats()` (`grid-tick.ts:166`) has no production caller either — the `qDayByZone`/`nutrientQByZone` rollups exist only for tests.
- **`qualify channels` cannot change a decision:** `qDay` is written at `grid-tick.ts:625` and read only by snapshot/delta/bench code; no consumer in `src/` uses it to grade, settle, price, or score (grep for `.qDay` and `qDayByZone` found only grid-tick/io/layers and tests).

## Fix

1. Wire the dead helpers into the live loop: `sprayDepositCell` into spray settlement, `headlandMask`/`workedMean` into zone rollups, `resampleLayer` into LOD observer thumbnails, `encodeFieldDelta`/`decodeFieldDelta` into session snapshot replay, `enforceLOD` into `ensureFieldGrid`, and `lastGridTickStats`/`qDayByZone` into `buildObservation` or harvest quality.
2. Give each declared layer a single documented writer in the tick (stage 3) and remove any that remain purely advisory from `LAYER_NAMES`.
3. Shrink `scripts/unused-exports-baseline.json` as callers are added and update `lat.md/spatial-internals.md` to match the resulting live set.

## Evidence citations

`src/farmbench/engine/spatial/layers.ts#LAYER_NAMES:36-55`, `#QUALITY_CHANNELS:23-30`, `#readCell:162`, `#resampleLayer:247`; `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell:200-207`; `src/farmbench/engine/spatial/io.ts#benchNightClose:179-219`, `#headlandMask:136-144`, `#workedMean:147-161`; `src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats:166`, `#encodeFieldDelta:1000-1035`, `#updateDirtyChunks:385-533`; `src/farmbench/engine/spatial/parallel/lod.ts#enforceLOD:69`; `scripts/unused-exports-baseline.json:161-170`; `lat.md/spatial-realism.md#Grid truth:13-17`; probes `probe.ts#inventory`, `probe2.ts#year-planted-layers`.
