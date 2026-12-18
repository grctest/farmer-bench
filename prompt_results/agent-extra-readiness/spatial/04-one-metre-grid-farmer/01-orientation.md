# Stage 1 — Orientation

**Question:** under `--seed 1`, does the agent see whether a grid exists, its cell size and its ruleset
gating before it relies on cell data?

## What works (source-verified)

- The single realism mode is stamped on every run: `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS`
  is `{ cellM: 1, zonesEnabled: true, gridEnabled: true }` (:82–86) and
  `#resolveRunConfig` forces `rulesetId: 'realism_v1'` (:233). Live-caller chain:
  `facade#createRun` → `run-config#applyRunConfigToState` (:405) → opening state. This matches
  `lat.md/architecture.md#Rulesets and comparability` and `lat.md/spatial-realism.md#Grid truth`.
- The opening farm physically carries a grid ref and two zones:
  `src/farmbench/engine/scenario.ts#buildStartingState` (:729–750) calls
  `#attachRealismZonesToField` (:414–436), which sets `gridRef` from `#buildGridRefForField` (:507–535)
  with default `cellM = 1` (:513) and `zones`. Field dimensions are 200 m × 809 m (:711–712).
- The gate is `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` (:606–610): true when any field
  has both `gridRef` and `zones`. With the canonical opening this is true from tick 0.
- The public read tool exists and is registered: `src/farmbench/tools/registry/grid.ts#gridToolEntries`
  (:134–257), order 1.7, `domain: 'observe'`, `phase: '*'`, `readOnly: true`, spread into
  `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (:135). It returns per field:
  `grid` (the `gridRef`: `cellM`, `widthCells`, `heightCells`, `chunkCells`), `liveGrid`, `activeOrders`,
  `dirtyZones` and persisted snapshot layer/delta checksums. `gridRef` geometry is present even when the
  live world is absent, so an agent can learn `cellM: 1` before acting.
- `liveGridSummary` (:49–132) returns `cellM`, `checksum`, `liveChecksum`, whole-field and per-zone moisture,
  `lastNightClosed`, LOD state (`ladder: [1,5,10]`, `degraded`, warning, cells/chunks/dirty counts,
  `fieldQDay`, `qDayByZone`) and zone strips. The dispatcher always supplies the needed context:
  `src/farmbench/runner/dispatcher.ts#createSession` creates a session `gridWorld` (:431) and the tool
  context passes `gridWorld` + `rollupCache` (:1546–1547).
- `lat.md/tool-plumbing.md#Grid observability tool` documents exactly this geometry-only, capped-at-25
  read surface; no raster array is ever returned.

## What is broken / missing for an AI agent

- **Live raster evidence is not available at orientation time.** Rasters are allocated lazily inside the
  first live grid tick (`ensureFieldGrid`, see `03-allocation.md`), not at scenario build: `gridRef` is a
  ref only (`scenario.ts#buildGridRefForField` comment :503–505). Before the first `end_phase`,
  `get_grid_status.liveGrid` is `null` (grid.ts:53–59) even though `gridRef` is present. An agent that
  wants to "verify rasters are allocated" must advance a phase first; the tool gives no explicit
  `allocated: false` reason. This is a small observability gap, not a functional failure.
- **Ruleset gating is not in the grid tool row.** `get_grid_status` exposes `gridRef.cellM` but not
  `runConfig.rulesetId` / `spatial.gridEnabled`. The agent infers gating from grid geometry presence;
  there is no tool result field that says `realism_v1` / `gridEnabled: true`. (`gridEnabled`/`zonesEnabled`
  are stamped into state but are not consulted by any engine gate — only field shape is; grep of
  `gridEnabled` shows only run-config, advanced-systems-state and invariants.)

## How to fix

- Add `allocated`/`reason` to `get_grid_status.liveGrid` (e.g. `not-yet-ticked`) so orientation is honest
  at day 0, or allocate rasters on scenario build via `ensureFieldGrid`.
- Include `runConfig.rulesetId` and `runConfig.spatial.gridEnabled` in the grid status row so the agent
  sees the ruleset gate in the same call as the cell size.

## Evidence chain

`run-config#SPATIAL_DEFAULTS` → `scenario#attachRealismZonesToField` → `grid-tick#gridTickEnabled` →
`registry/grid.ts#gridToolEntries` → `dispatcher#toolContext.gridWorld`. **source-verified**.
