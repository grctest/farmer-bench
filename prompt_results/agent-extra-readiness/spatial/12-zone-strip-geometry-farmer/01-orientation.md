# 01 — Orientation: see zone acres, grid dimensions and strip ranges before acting

## Intent

`lat.md/spatial-realism.md#Field zones` defines 1..6 zones per field with
explicit acreage, `FIELD_ZONES_MAX = 6`, tolerance `ZONE_ACRES_TOLERANCE = 0.01`
and tail headland. `lat.md/tool-plumbing.md#Live grid summary` promises the
`get_grid_status` tool resolves `gridEntryFor` → `zoneStripsForField` →
`cachedZoneMean` and returns cell/grid telemetry to the agent. The audit brief
requires the agent to see per-zone strip row ranges, covered-cell counts and
headland exclusions **before `end_phase`**.

## Source trace

- `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` (612) gates the
  tick on `field.gridRef !== undefined && field.zones !== undefined`.
- `src/farmbench/tools/registry/grid.ts#liveGridSummary` (52) returns `null`
  unless the invocation context has `gridWorld`, `seed` and `rollupCache`, then
  resolves `gridEntryFor(seed, fieldId, world)` (grid-tick.ts:811). If no entry
  has been allocated, the summary is `null` — even though the field already
  carries `gridRef` and `zones`.
- `liveGridSummary` builds `strips` with `zoneStripsForField` (grid.ts:69):
  each zone exposes `startRow`, `startCol`, `rows`, `cols`, `coveredCells`, and
  the top level computes `headlandRows = rows - coveredRows`.
- `src/farmbench/engine/scenario.ts#buildStartingState` (725–744) already
  attaches `buildOpeningStripZonesForField` and `attachRealismZonesToField` to
  every opening field, so zone acres and `gridRef` are in opening state.
- `src/farmbench/engine/observe.ts#buildObservation` (5509) does not carry
  `strips`, `headlandRows` or `gridRef` (probe 4 confirms).

## Probe evidence (seed 1)

`probes/probe-01-orientation.seed1.ts` / `.out`:

- Opening field `F-001`: `acres: 40`, `widthM: 200`, `lengthM: 809`,
  `gridRef { cellM: 1, widthCells: 200, heightCells: 809 }`, zones
  `Z-01 20 ac`, `Z-02 20 ac` (equal split).
- `get_grid_status` **before any tick**: `code: OK`, `gridRef` present,
  **`liveGrid: null` and `strips: null`**.
- `get_grid_status` after `advance_one_day`: `liveGrid` populated,
  `strips.zones = { Z-01: [{ startRow: 0, rows: 405, cols: 200, coveredCells: 81000 }], Z-02: [{ startRow: 405, rows: 404, cols: 200, coveredCells: 80800 }] }`,
  `headlandRows: 0`.
- `probes/probe-05-public-zone-config.seed1.ts` shows the agent can configure
  deliberate uneven acreage through the public surface: `define_management_zones`
  with `plan: [{id: 'Z-01', acres: 28}, {id: 'Z-02', acres: 12}]` returns
  `code: OK`, `headlandAcres: 0`; `get_management_zones` reports `sharePct`
  70/30; after one day `get_grid_status` reports `566/243` rows.

## What works

- Zone acreage, yield potential and `gridRef` dimensions are observable at the
  opening state through `get_management_zones` and `get_grid_status`.
- After the first tick, per-zone strip ranges, `coveredCells` and `headlandRows`
  are surfaced by `get_grid_status` and are seeded from the exact same
  `zoneStripsForField` code the tick uses.
- The public `define_management_zones` path works for setting uneven acreage.

## What is broken or missing

1. **F-01 (Medium) — strips are invisible before the first tick.** The grid
   entry is allocated lazily in `applyGridTickToState` (via `ensureFieldGrid`),
   not at session start. `gridEntryFor` returns `undefined` during the opening
   Morning phase, so `liveGridSummary` returns `null` and no strip rows,
   covered-cell counts or headland rows are available before the agent's first
   `end_phase`. That violates the prompt's explicit observability requirement.
2. **F-05 (Low) — docs drift.** `lat.md/tool-plumbing.md#Live grid summary`
   lists `cellM`, `checksum`, `moistureMm` and `zoneMoistureMm` but does not
   mention the `strips` payload (`zones[*].coveredCells`, `headlandRows`) that
   the tool actually returns.
3. **F-07 (Low) — proposed harness is a no-op.** `bun run farmbench smoke
   --seed 1` emits `m0_noop_clock_smoke` ("does not run farm mechanics") and has
   no zone configuration argument; the agent has to use
   `define_management_zones` or a dispatcher probe.

## Fix

- In `src/farmbench/tools/registry/grid.ts#liveGridSummary`, when
  `gridEntryFor(...)` is `undefined` but `field.gridRef` and `field.zones`
  exist, derive `zoneStripsForField` from the persisted geometry (refactor it
  to accept `{ rows, cols }` or wrap the `gridRef`; no raster allocation
  required) and report the strip rows, `coveredCells` and `headlandRows`; leave
  `moistureMm`/`zoneMoistureMm` nullable until the entry exists. Alternatively
  allocate the grid entry during session initialization.
- Add the `strips` payload to `lat.md/tool-plumbing.md#Live grid summary` and
  add a regression test that invokes `get_grid_status` before the first
  `end_phase` and asserts non-null strip rows for a 70/30 field.
- Update the prompt/CLI docs to point at `define_management_zones` (or extend
  `smoke`) instead of claiming `smoke` configures zones.
