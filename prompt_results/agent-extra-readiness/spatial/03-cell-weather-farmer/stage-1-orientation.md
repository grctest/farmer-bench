# Stage 1 — Orientation

Question: under realism, does the agent see grid weather state and any LOD downgrade notice before it acts?

## What works

- `GRID_LOD_DOWNGRADE` notices are appended by `applyGridTickToState` and reach the Morning briefing through `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`; `grid-tick.ts:1170-1195`).
- `get_grid_status` (`src/farmbench/tools/registry/grid.ts#gridToolEntries`) publishes LOD `ladder: [1,5,10]`, `degraded`, `warning`, `estMB`, cells/chunks, dirty counts, `fieldQDay`, `qDayByZone`, live and archive checksums and per-zone moisture.
- A `--cellM` can still be 5 or 10 (`resolveSpatialConfig`, `run-config.ts:120-132`), and `gridTickEnabled` requires a field with both `gridRef` and zones (`grid-tick.ts:344-350`).

## What is missing

- No tool exposes the per-cell weather inputs the tick computes: `precipFactor`, `tempDeltaC`, `hailSwath01` or `driftExposure01`. The agent sees their downstream moisture and `q_day` aggregates only.
- There is no weather-per-cell diagnostic comparable to `lastGridTickStats()`; `GridFieldStats` carries quality and dirty counts, not weather.

## Assessment

Orientation covers LOD degradation and grid geometry, but not the cell-weather state itself. An agent can act on the aggregate outcome, not inspect the driver.

Runtime behavior: **not re-probed**.
