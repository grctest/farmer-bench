# 01 — Orientation

## Question

Under `--seed 1`, does the agent see which world and rollup cache its session
owns before it acts?

## Design docs

- `lat.md/spatial-realism.md#Grid truth` — raster truth lives in a run-scoped
  world keyed by `seed::fieldId`, with its own rollup cache.
- `lat.md/architecture.md#Run lifecycle` — `createRun`/`endPhase` and the
  tool-invocation boundary.

## Source trace

- `createSession` assigns each session a fresh `GridWorld` and
  `gridWorld.rollupCache`
  (`src/farmbench/runner/dispatcher.ts:443`, `468`, `473`).
- `get_grid_status` (`src/farmbench/tools/registry/grid.ts:135–230`) calls
  `liveGridSummary` (`grid.ts:49–132`).
- `liveGridSummary` returns `null` unless `gridWorld`, `seed` and
  `rollupCache` are present **and** `gridEntryFor(...)` finds an allocated grid
  entry (`grid.ts:55–63`).
- Grid entries are not created by `createRun`; they are allocated lazily by
  the first `applyGridTickToState` → `ensureFieldGrid`
  (`src/farmbench/engine/spatial/grid-tick.ts:1605–1620`).
- The `get_grid_status` payload contains `grid` geometry, `liveGrid`,
  `activeOrders`, `dirtyZones` and `snapshotLayers`; it contains no `seed` or
  `worldScope` when `liveGrid` is `null`.

## Probe (seed 1, opening Morning phase)

`get_grid_status` called immediately after `createSession`:

```text
openingLiveGrid: null
openingGridKeys: ["fieldId","grid","liveGrid","activeOrders","dirtyZones","snapshotLayers"]
openingStoreSize: 0
```

After the first phase tick, the same call exposes
`liveGrid.checksum`, `liveGrid.liveChecksum`, `liveGrid.moistureMm`,
`liveGrid.zoneMoistureMm`, and `liveGrid.cache = {scope, version, bumps}`.

## What works

- Once the grid entry exists, the agent can read its world checksum, live
  checksum, per-zone means and cache scope/version/bumps for its own session.
- The same tool output for session B exposes B's own `scope` (`world-3`) and
  B's own checksum after B ticks.

## What is broken or missing

- **F-03 (Medium):** before the first phase tick, the agent sees `liveGrid:
  null` and no checksum, cache scope, version or bumps, so it cannot orient or
  compare worlds while choosing between sessions.
- The tool payload does not include `seed` or an explicit world identifier, so
  even the "own world" identity must be inferred from the opaque `scope` string.

## Fix

- Allocate opening field grids in `createSession` (or lazily on the first
  `get_grid_status` call) via `ensureFieldGrid` with the session `gridWorld`, or
- return orientation fields (`worldScope`, `seed`, `cacheVersion`, `cacheBumps`,
  `checksum: null`, `allocated: false`) when the entry is absent.
- Include the seed/world scope alongside `cache` so a session can prove which
  world it owns before acting.
