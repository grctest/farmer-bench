# 01 — Orientation

**Question:** under `--seed 1`, does the agent see whether a grid exists, its
cell size and its ruleset gating before it relies on cell data?

## What the docs promise

- `lat.md/spatial-realism.md#Grid truth`: "There is no standard/realism toggle:
  `SPATIAL_DEFAULTS` keeps zones and grid on at `cellM: 1`, and
  `gridTickEnabled` is true when a field carries a grid ref and zones", and
  "the gate is `gridTickEnabled`: it returns false for `standard` and otherwise
  requires a field carrying both a grid ref and zones."
- `lat.md/tool-plumbing.md#Grid observability tool`: `get_grid_status` is the
  only grid entry; each row exposes `gridRef` geometry (`cellM`, `widthCells`,
  `heightCells`, `chunkCells`) so an agent cannot reconstruct rasters.

## What the code does

- `createRun` with seed `1` produces `runConfig.rulesetId === 'realism_v1'` and
  `state.fields[0].gridRef` built by
  `src/farmbench/engine/scenario.ts#buildGridRefForField` (default 1 m), plus
  two zones (`Z-01` 20 ac, `Z-02` 20 ac) attached by
  `attachRealismZonesToField`. `gridTickEnabled(state)` is `true`.
- `get_grid_status` (`src/farmbench/tools/registry/grid.ts#gridToolEntries`)
  returns per field: `grid` (`fieldId`, `cellM: 1`, `widthCells: 200`,
  `heightCells: 809`, `chunkCells: 64`), `liveGrid`, `activeOrders`,
  `dirtyZones`, `snapshotLayers`.
- `liveGrid` is **`null` before the first grid tick** because
  `gridEntryFor(seed, fieldId, world)` finds no entry until
  `ensureFieldGrid` runs inside `applyGridTickToState`. The dispatcher does
  attach `gridWorld`/`rollupCache` (`src/farmbench/runner/dispatcher.ts:1586`),
  so after one phase `liveGrid` populates (probe 4).
- `get_field_status` and `buildObservation` expose **no** grid geometry:
  `mentionsGridRef: false`, `mentionsCellM: false`, `mentionsGrid: false`
  (probe 1). The observation does carry `zones`/`zoneCount` but not the grid.
- `gridTickEnabled` (`src/farmbench/engine/spatial/grid-tick.ts:612`) checks
  only `field.gridRef !== undefined && field.zones !== undefined`. There is no
  ruleset branch, and `RulesetId` has a single member (`'realism_v1'`,
  `src/farmbench/engine/state/advanced-systems-state.ts:18`). No tool or
  observation publishes the ruleset.

## Runtime evidence (`--seed 1`)

From `probes/probe-01-orientation.seed1.out`:

| Surface | Grid visible? | cellM visible? | Ruleset visible? |
|---|---|---|---|
| `get_grid_status` (`grid`) | yes | yes (`1`) | no |
| `get_grid_status` (`liveGrid`, pre-tick) | null | null | no |
| `get_field_status` | no | no | no |
| `buildObservation` | no | no | no |

## Verdict

**Observed, with a caveat.** The agent can discover that a grid exists and its
cell size from `get_grid_status.grid` before relying on cell data, and a 1 m
grid is always present on `realism_v1`. But:

1. the "ruleset gating" the docs describe does not exist in `gridTickEnabled`
   (no `standard` branch, no ruleset on any surface) — see finding F2;
2. the observation / `get_field_status` paths never mention the grid, so an
   agent that only reads the observation will not know a 1 m raster exists;
3. `liveGrid` is null until the first phase has ticked — expected, but worth
   knowing before interpreting `liveGrid: null` as "no grid".
