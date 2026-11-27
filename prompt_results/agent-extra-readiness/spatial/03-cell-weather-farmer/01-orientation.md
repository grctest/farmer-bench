# Stage 1 — Orientation

## Question

Under `realism_v1`, does the agent see grid weather state and any LOD downgrade notice before it acts?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth` says rasters hold per-cell layers advanced on a fixed grid cadence in dirty chunks, and that `applyGridTickToState` advances the world. `lat.md/spatial-internals.md#Level of detail` says `lodBriefingWarning` surfaces downgrades to the agent, and the header of `src/farmbench/engine/spatial/grid-tick.ts:37-39` promises every LOD downgrade appends a `GRID_LOD_DOWNGRADE` notice "visible in the Morning briefing via `buildObservation`". `lat.md/spatial-realism.md` also scopes realism behind data presence: `standard` never allocates rasters.

## What works

- `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled:217-222` gates the whole path on `rulesetId !== 'standard'` and a field carrying both `gridRef` and `zones`; `applyGridTickToState:679` returns input state by reference otherwise.
- In a `--seed 1` realism run, opening field `F-001` has `gridRef` (`cellM 10`) and one zone (`s03-season.ts`: `gridRef? true zones 1`).
- `get_grid_status` is registered in the public observe domain (`src/farmbench/tools/registry/observability.ts#getGridStatus:450-538`) and dispatches successfully at opening (`code OK`, one grid row). After ticks it reports `cellM`, `checksum`, `moistureMm` and `zoneMoistureMm` (probe row: `{"cellM":10,"checksum":"32496af0","moistureMm":153.95,"zoneMoistureMm":{"Z-01":153.95}}`).
- Generic notices are published by `src/farmbench/engine/observe.ts#buildObservation:847-848`; probe observations after 324 phases listed notice codes such as `ZONE_COMPLETE` and `WORK_ORDER_COMPLETE`, so a `GRID_LOD_DOWNGRADE` notice would be visible if it were emitted.

## What is broken or missing for an AI agent

- **No orientation summary on the observation surface.** Probe: `OPENING obs keys with grid/lod/qday []`; `get_grid_status` at opening returns `liveGrid: null` because no tick has allocated a world, with no explanation that this is normal before the first tick. `lat.md/tools.md#Observations` promises a compact view of farm truth, but grid presence/cadence is not in it.
- **No LOD downgrade is reachable through tools.** `maxGridMB` is never supplied by `createSession` (which calls `createGridWorld()` with no cap) or by any tool/config; the default is 256 MB. Probe `s03-lod-hail.ts`: default cap at 1 m on the opening field → `estMB 16.66`, `degraded false`, `warning null`. A direct engine call with `maxGridMB: 0.0001` does emit `GRID_LOD_DOWNGRADE` with `lodDegraded [true]`, proving the mechanism works but is not agent-reachable (finding F6).
- **The named briefing helpers are unwired.** `src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning:57` and `#enforceLOD:69` have no production callers outside `lod.ts`; the live path uses `#decideLOD:83` directly.

## Fix

1. Add a compact `grid` block to `buildObservation` under realism: fields with `gridRef`, `cellM`, `tick cadence`, `lodDegraded`, `lodWarning` and a pointer to `get_grid_status`.
2. Expose `maxGridMB` through run config → `createSession` → systems, or call `enforceLOD` inside `ensureFieldGrid` so the briefing warning is the canonical source for both the notice and the observation.
3. At opening, return a `liveGrid: null` reason such as `not_allocated_until_first_tick` rather than a bare null.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled:217`, `#applyGridTickToState:673`, `#GRID_LOD_NOTICE_CODE:122`, `:703-716`; `src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning:57`, `#enforceLOD:69`, `#decideLOD:83`; `src/farmbench/tools/registry/observability.ts#getGridStatus:450`; `src/farmbench/engine/observe.ts:847`; probes `s03-season.ts`, `s03-lod-hail.ts`. Findings F5/F6 in [findings-and-fixes.md](findings-and-fixes.md).
