# Stage 1 — Orientation

## Question

Under `--seed 1`, does the agent see the declared layer and quality-channel inventory before it acts?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth` (lines 13–17) names the full truth set: `[[src/farmbench/engine/spatial/layers.ts#LAYER_NAMES]]` and `#QUALITY_CHANNELS`, with `[[src/farmbench/engine/spatial/grid.ts#createGridRef]]` defining geometry. `lat.md/tools.md#Observations` says compact views expose farm truth, and `lat.md/tool-catalog.md#Observation and memory` names `[[src/farmbench/tools/registry/observability.ts#observabilityToolEntries]]` as the telemetry surface. The agent should be able to learn which 18 layers and 6 channels exist, and that the checksum covers them.

## What works

- The inventory itself is a complete, closed enumeration: `LAYER_NAMES` (`layers.ts:36-55`) has 18 names (12 soil/crop layers + 6 `q*` layers); `QUALITY_CHANNELS` (`layers.ts:23-30`) has 6 names. The `--seed 1` probe printed all 24 names and `GRID_ESTIMATE_LAYERS=27`.
- `get_grid_status` is registered in `observabilityToolEntries` (`observability.ts:1425`) with phase `*`, so it is callable from every interactive phase. The persona probe reached it through `invokeTool(session, 'get_grid_status', { fieldId })` and got `ok: true`, `code: 'OK'`.
- The tool's geometry block is accurate: probe4 showed `{ cellM: 1, widthCells: 200, heightCells: 809, chunkCells: 64 }`, matching the state's `gridRef`.
- `liveGridSummary` (`observability.ts:411-448`) is genuinely live through the dispatcher: `invokeToolCore` passes `gridWorld` and `rollupCache` into the tool context (`dispatcher.ts:1308-1318`), so the checksum is the resident grid entry's checksum, not a stale state field.

## What is broken or missing for an AI agent

- **The inventory is not in the observation or the tool result.** The probe's `liveGridKeys` were exactly `[cellM, checksum, moistureMm, zoneMoistureMm]`; `exposesAllLayerValues: false`. There is no `layers` or `channels` key, no count, no per-layer mean, and no `section='layers'|'channels'` argument. An agent cannot tell that 18 layers exist, let alone that 17 of them are inert.
- **`liveGrid` is null outside a dispatcher session.** `liveGridSummary` returns `null` unless `context.gridWorld`, `context.seed` and `context.rollupCache` are all present (`observability.ts:416-422`). A direct/legacy tool caller with no world sees no grid at all, even when a grid exists in the module-global store.
- **The smoke baseline seeds nothing.** `bun run farmbench smoke --seed 1` returned `m0_noop_clock_smoke`, 4 phase advances, a state hash, and the explicit notice "does not run farm mechanics and is not a scored benchmark run." No field, zone, or raster is seeded, so it cannot serve as the layer-inventory orientation step the prompt envisions.
- **No layer/channel vocabulary in the briefing.** `buildObservation` (`engine/observe.ts#buildObservation`) carries many views but nothing keyed to `LAYER_NAMES` or `QUALITY_CHANNELS`; the grid only appears via the dedicated observability tool.

## Fix

1. Extend `liveGridSummary` (`observability.ts:411-448`) to return `inventory: { layers: LAYER_NAMES, channels: QUALITY_CHANNELS }` plus `layers` and `channels` sections of per-field means, paged with the existing `readCursorLimit` / `paginate` helpers (cap 25), so an agent sees every declared name and its live value.
2. Add a `section: 'geometry' | 'layers' | 'channels'` argument to `get_grid_status` (`observability.ts:450-538`) and surface `lastNightClosed` and `dirtyChunks` so the agent can tell whether the grid is actually advancing.
3. Either add a `--grid` flag to `runSmokeCommand` that allocates a seeded field and prints the layer count + checksum, or correct the docs to state that smoke is clock-only and orientation must start from a realism run.

## Evidence citations

`src/farmbench/engine/spatial/layers.ts#LAYER_NAMES:36-55`, `#QUALITY_CHANNELS:23-30`; `src/farmbench/tools/registry/observability.ts#liveGridSummary:411-448`, `#getGridStatus:450-538`, `#observabilityToolEntries:1421-1439`; `src/farmbench/runner/dispatcher.ts:1308-1318`; `lat.md/spatial-realism.md#Grid truth:13-17`; probes `smoke.out`, `probe.ts#inventory/orientation`, `probe4.ts`.
