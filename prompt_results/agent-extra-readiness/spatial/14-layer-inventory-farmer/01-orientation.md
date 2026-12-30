# 01 — Orientation

## Question

Under `--seed 1`, does the agent see the declared layer and quality-channel inventory before it acts?

## What the docs promise

- `lat.md/spatial-realism.md#Grid truth` declares 18 SoA float layers plus six quality channels and says `LAYER_NAMES` / `QUALITY_CHANNELS` name the tracked fields.
- `lat.md/spatial-internals.md#Grid IO` says `GridSnapshot` holds every raster from `LAYER_NAMES` plus the six `runningDayQ` accumulators.

## What actually happens (runtime-probed)

Command: `bun run farmbench smoke --seed 1` and a `--seed 1` dispatcher probe (`/tmp/layer-inventory-probe.ts`, `/tmp/layer-persist-probe.ts`).

- `bun run farmbench smoke --seed 1` does **not** seed a field or run farm mechanics. It returns `kind: "m0_noop_clock_smoke"`, `phasesAdvanced: 4`, `finalClock.ticks: 4`, and states in its own output: `"This smoke test does not run farm mechanics and is not a scored benchmark run."` Source: `src/farmbench/cli/commands/smoke.ts`.
- `createRun({ seed: "1" })` creates 1 field (`F-001`) that carries both `gridRef` and zones (`Z-01`, `Z-02`). `get_grid_status` is callable immediately, but `liveGrid` is `null` before the first grid tick (allocation happens lazily in `ensureFieldGrid` during `applyGridTickToState`).
- After 4 `end_phase` calls (one full day), `get_grid_status` returns a `liveGrid` object whose keys are only: `cellM`, `checksum`, `liveChecksum`, `moistureMm`, `zoneMoistureMm`, `lastNightClosed`, `lod`, `cache`, `strips`. There are no per-layer means and no per-channel means in the agent-facing payload.
- The full inventory exists only in the dashboard-side `spatialView` (`src/_elysia/app/src/sessions/observation.ts:7938`, using `LAYER_NAMES`, `QUALITY_CHANNELS`, `LAYER_UNITS`, `DEFAULT_ADVANCED_LAYERS`, `layerExtent`), which is not exposed through any agent tool.

## What works

- Geometry is visible before acting (`cellM: 1`, `widthCells: 200`, `heightCells: 809`, `chunkCells: 64`).
- Once allocated, the checksum and live checksum are visible, so an agent can detect that grid state exists.

## What is broken or missing for an agent

1. **No declared layer inventory in the agent tool surface.** An agent cannot see the 18 layer names, units, or which are advanced vs seed-only from `get_grid_status`. The inventory exists in `src/farmbench/engine/spatial/layers.ts#LAYER_NAMES` and in the dashboard `spatialView`, but not in `src/farmbench/tools/registry/grid.ts`.
2. **`liveGrid` is null before the first tick.** The agent's first orientation call shows geometry only, with no signal that the inventory will appear after an agronomy tick.
3. **The prompt's suggested smoke command is a no-op.** `bun run farmbench smoke --seed 1` never seeds a field, so it cannot be used as evidence of layer inventory.

## How to fix

- In `src/farmbench/tools/registry/grid.ts#liveGridSummary`, add a bounded `layers` object (one row per `LAYER_NAMES` with mean, extent, unit, and `advanced` flag from `DEFAULT_ADVANCED_LAYERS`) and a `qualityChannels` object (one row per `QUALITY_CHANNELS` with layer name and weight from `DEFAULT_SENSITIVITIES`). Reuse `fieldMean`/`layerExtent` from `src/farmbench/engine/spatial/layers.ts`; paginate or cap the payload.
- Add an explicit `inventoryPending: true` / `allocated: false` flag when `gridEntryFor(...)` returns `undefined`.
- Add a `farmbench smoke --grid --seed 1` path (or make `smoke` allocate and assert all 18 layers) so the documented smoke probe actually exercises the grid inventory.
