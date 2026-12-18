# Stage 1 — Orientation

**Question (prompt §3.1).** Under `--seed 1`, does the agent see each zone's acres, grid dimensions
and strip row ranges before it acts?

## What works (source-verified)

- The public tool surface can author uneven zones. `define_management_zones`
  (`src/farmbench/tools/registry/advanced-systems.ts#DEFINE_MANAGEMENT_ZONES` :2398, entry :2658–2763)
  accepts an explicit `plan` of `1..6` zones with per-zone `acres`, commits through
  `createFieldZones` (:2743) and returns `zoneCount`, `headlandAcres` and the described zones
  (:2751–2760). This is the reachable path for the persona's 70/30 setup; the default opening is
  two *equal* thousandth-acres strips (`src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField`
  :322–375), so an agent must call this tool to create uneven acreage.
- Opening fields carry both realism seams: `scenario.ts` :425–435 sets `zones` and `gridRef`
  (`buildGridRefForField`). `gridRef` geometry (`cellM`, `widthCells`, `heightCells`, `chunkCells`) is
  published by `get_grid_status` at
  `src/farmbench/tools/registry/grid.ts#gridToolEntries` :187–217, field `grid` :216. The tool is
  `phase: '*'`, `readOnly: true` (:136–144), so it is callable in Morning before mutations.
- In an established dispatcher session the live context always carries the three inputs the strip
  readout needs: `src/farmbench/runner/dispatcher.ts` :1537–1554 sets `seed` (:1543),
  `gridWorld` (:1546) and `rollupCache` (:1547). `ToolInvocationContext` declares them
  (`src/farmbench/tools/registry-types.ts` :52–54). `createSession` builds an empty grid world
  (:431) and restores persisted field grids when snapshots are supplied (:432–434).

## What is broken / missing for the agent

- **Strip row ranges are `null` on the opening phase.** `liveGridSummary`
  (`src/farmbench/tools/registry/grid.ts#liveGridSummary` :49–63) returns `null` when the live grid
  entry does not exist: `gridEntryFor(context.seed, field.id, world)` at :62 is `undefined` for a
  fresh run (no `gridSnapshots` on `createSession`), so :63 returns `null`. A fresh `--seed 1`
  session has no grid entry until the first agronomy tick calls `ensureFieldGrid`
  (`src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid` :729–800, store write :799) via
  `applyGridTickToState`. Therefore on day-1 Morning, before the agent can call `end_phase`,
  `get_grid_status` returns grids with `liveGrid: null` — no strip rows, no `headlandRows`, no
  per-zone moisture. This directly defeats the "before it acts" requirement in the prompt.
- **Zone acres are not in the strip readout.** `liveGridSummary` builds `strips.zones[zoneId]` with
  `startRow/startCol/rows/cols/coveredCells` (`grid.ts` :81–92) and `zoneMoistureMm` (:69–80), but
  does not echo `acres`, the acreage share, or `weightTotal`. An agent verifying a 70/30 mapping
  must cross-reference a separate zone reader (`get_management_zones` /
  `src/farmbench/tools/registry/advanced-systems.ts#get_management_zones` :2766+), so proportionality
  is not verifiable in one call.

## How to fix

1. In `createSession` (`src/farmbench/runner/dispatcher.ts` ~431) eagerly call `ensureFieldGrid`
   for each field carrying `gridRef` and `zones`, or make `liveGridSummary` fall back to deriving
   strips from `field.gridRef` geometry (`src/farmbench/engine/spatial/grid.ts#gridGeometryFor`)
   when no live entry exists, returning `strips` with a `live: false` marker instead of `null`.
2. Add `acres`, `share` and `headlandCells` to each `strips.zones[zoneId]` row in
   `src/farmbench/tools/registry/grid.ts#liveGridSummary` so orientation is self-contained.

**Docs:** `lat.md/tool-plumbing.md#Grid observability tool` (:95–113),
`lat.md/spatial-realism.md#Field zones` (:7–13), `lat.md/tools.md#Observations`.
**Runtime:** not re-probed (operator instruction).
