# Stage 1 — Orientation

## Question

Under `--seed 1`, does the agent see whether a 1 m grid exists, its cell size, and its ruleset gating before it relies on cell data?

## Intended contract (docs)

`lat.md/architecture.md#Rulesets and comparability` (line 25) says `realism_v1` enables grid truth while `standard` stays legacy-identical. `lat.md/catalog.md#Run configuration` (line 17) points at `resolveSpatialConfig`/`parseSpatialCellM` for grid geometry. `lat.md/tool-catalog.md#Observation and memory` (line 11) exposes `get_grid_status` through `observabilityToolEntries`, and `lat.md/tools.md#Observations` (lines 21-24) promises compact agent views of farm truth.

## What works

- `createRun({seed:'1', rulesetId:'realism_v1', spatial:{cellM:1}})` produces `runConfig.spatial = {cellM:1, zonesEnabled:true, gridEnabled:true}`, one zone on `F-001`, and `gridRef = {cellM:1, widthCells:200, heightCells:809, chunkCells:64}`; `gridTickEnabled(state)` is `true`. Standard seed 1 has no `gridRef`, no zones, and `gridTickEnabled:false` (probe `orientation`).
- `get_grid_status` is registered and reachable: `invokeTool(session,'get_grid_status',{})` returned `ok:true` and reported the stored `gridRef`; `get_zone_detail`, `get_zone_alerts`, and `get_management_zones` are also registered (probe `toolSurface`, 427 tools).
- The exported schemas for the grid/zone tools include the needed `fieldId`, `cursor`, `limit`, and `zoneId` keys through `lat.md/tool-domains.md#Schema fallbacks`' generated fallback path (`sp04-schema.ts`), so a native tool caller can address a field and page results.
- `src/farmbench/engine/facade.ts#createRun:101-104` deliberately resolves run config *before* building starting state so realism fields actually carry `gridRef`/zones; this is a correct, load-bearing fix.

## What is broken or missing for an AI agent

- **No grid in the base observation.** `buildObservation`'s field view for `F-001` has 26 scalar keys (`soilWaterMm`, `gddAccrued`, …, `locationM`) but no `gridRef`, `cellM`, raster allocation state, or coverage mode; `get_observation` alerts contained no grid/mask entries (`sp04-obsmatch.ts`). The only "grid" string in the observation transcript was the prior `get_grid_status` tool call itself (`sp04-obsmatch2.ts`). An agent must know to call a specialist tool before it can rely on cell truth.
- **No live raster at orientation time.** `get_grid_status` returned `gridRef` but `liveGrid:null` and `gridWorld.store.size:0` at session creation (probe `allocationObservability`). Allocation is deferred to the first tick (`scenario.ts:265`, "Ref only — no raster allocation (deferred to §B tick wiring)"), yet nothing in the tool result says `allocated:false / waiting-for-first-tick`.
- **Accepting `--cellM 1` under `standard` is a silent trap.** `src/farmbench/engine/run-config.ts#resolveSpatialConfig:109-111` honors the override value but forces `zonesEnabled:false, gridEnabled:false`, and `createRun` then emits no `gridRef`; no warning or rejection reaches the agent.
- **`liveGrid` depends on hidden session context.** `src/farmbench/tools/registry/observability.ts#liveGridSummary:424-430` returns `null` unless `context.gridWorld`, `context.seed`, and `context.rollupCache` are all present, so identical calls from a direct/legacy caller and a dispatcher session disagree.

## Fix

1. Add a compact `grid` view to `src/farmbench/engine/observe.ts#buildObservation` carrying `cellM`, `rows`, `cols`, `cells`, `chunks`, `allocated` (from `gridEntryFor`), `checksum`, and `coverageMode` so a text-only agent sees grid truth without a second tool call.
2. Make `get_grid_status` return an explicit `allocation` reason (`'not-allocated-yet' | 'live' | 'no-session-grid-world'`) instead of a bare `null`.
3. Reject or warn on `--cellM 1` with `rulesetId:'standard'` in `src/farmbench/engine/run-config.ts#resolveSpatialConfig` so the agent is not told it has a grid it will never get.

## Evidence citations

`src/farmbench/engine/run-config.ts#resolveSpatialConfig:100-117`, `#REALISM_SPATIAL:53-58`, `#STANDARD_SPATIAL:46-51`; `src/farmbench/engine/facade.ts#createRun:90-141`; `src/farmbench/engine/scenario.ts#buildStartingState:436-450`; `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled:217-222`; `src/farmbench/tools/registry/observability.ts#getGridStatus:458-546`, `#liveGridSummary:419-456`; `src/farmbench/engine/observe.ts#buildObservation`; `--seed 1` probe fields `orientation`, `toolSurface`, `observationKeys`, `gridWorldStoreSizeAtCreate`, `observationGrid`.
