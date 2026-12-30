# Engine truth wins

## Scope

Zone commits and prices must read the persisted grid, not the observed summary.

## Documentation intent

- `lat.md/tool-plumbing.md#Live grid summary` — "settlement still reads the
  engine grid truth".
- `lat.md/scoring.md#Schema, observation and NAV` — the observation projects
  the state that settlement prices.
- `lat.md/spatial-internals.md#Cell kernels` — the grid tick advances the
  water/nutrient/quality slices and closes `q_day` at Night.

## Source verification

- The engine truth seam is `state.gridQuality`, written by
  `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` at the tail
  of the tick.
- `src/farmbench/engine/spatial/grid-tick.ts#gridQualityFactorFor` reads
  `state.gridQuality.fields[fieldId].qDay` / `.qDayByZone[zoneId]`.
- Harvest settlement consumes it: `src/farmbench/engine/crop-completion-harvest.ts:735`
  and `src/farmbench/engine/crop-completion.ts:1434` multiply realized quality
  by `gridQualityFactorFor(state, field.id, order.zoneId)`.
- Growing/perennial NAV consumes it: `src/farmbench/engine/realism/zone-nav.ts`
  reads `state.gridQuality?.fields[field.id].qDayByZone[zone.id] ?? qDay`.
- Zone commits write the persisted scalar state
  (`src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` →
  `applyProportionalFieldEffect`) and queue raster deltas for the next tick;
  neither reads `get_grid_status` output.

## Runtime observation (seed 1)

- A repo-wide search finds no tool handler that reads `liveGrid`,
  `zoneMoistureMm`, `moistureMm` or `qDayByZone` from call arguments.
- After a day tick the summary's `liveGrid.checksum` came from
  `gridEntryFor(seed, fieldId, world)`, while the settlement seam stayed in
  `state.gridQuality`.
- Forged summary arguments passed to `sell_spot` were rejected before any
  settlement path ran (`PHASE_NOT_ALLOWED` in the morning), with the state
  hash unchanged.

## Status

- Evidence class: `source-verified`, `runtime-probed`
- Outcome: **Pass** — prices and graded yield read persisted engine truth
  (`state.gridQuality`), not the observed summary.
- Caveat: `get_grid_status`'s LOD block reads the process-global last-tick
  stats instead of the session's own world (F-40-4). It is advisory only and
  does not enter settlement, but it can show another session's checksums.
