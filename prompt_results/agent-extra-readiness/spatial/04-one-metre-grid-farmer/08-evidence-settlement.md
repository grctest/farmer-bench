# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that the 1 m grid guarantee holds,
or is the mechanic cosmetic?

## What works (source-verified)

- **Grid truth reaches NAV.** `grid-tick#gridQualityFactorFor` (:274–287) reads `state.gridQuality.fields[
  fieldId].qDay` (or `qDayByZone[zoneId]`), clamps to [0,1], and is called by
  `src/farmbench/engine/crop-completion.ts:1429` and
  `src/farmbench/engine/crop-completion-harvest.ts:658`, where it multiplies `cumulativeQuality` and
  `biologicalYieldPerAcre` (:659–673). So closed `q_day` from the 1 m rasters changes realized yield and
  graded value — not a cosmetic or notice-only effect. `lat.md/spatial-realism.md#Grid truth` states this
  seam explicitly.
- **Observable evidence channels:** `get_grid_status` publishes `cellM`, `checksum`, `liveChecksum`,
  `moistureMm`, `zoneMoistureMm`, `lastNightClosed`, LOD state, `qDayByZone`, `fieldQDay`, dirty counts and
  persisted snapshot delta checksums (`tools/registry/grid.ts#liveGridSummary:49–132`, handler :134–257).
  `grid-tick#lastGridTickStats()` supplies the per-tick `phase`, `cells`, `dirtyBefore/Closed`, `checksum`
  (:1741–1754). A fixed-seed replay can compare `liveChecksum` across sessions (`lat.md/spatial-realism.md#Grid
  snapshots`).
- **Settlement evidence:** `lat.md/architecture.md#Run scoring` → `scoring#scoreFarmRun` uses the state that
  already absorbed grid quality through harvest; the grid tick is a live mutation in `runTick`, so a
  completed season's NAV reflects grid truth.

## What is broken / missing for an AI agent

- **Zone cell truth and zone coverage describe different geometry (prior F1, still present).**
  `grid-tick#zoneStripsForField` (:632–688) assigns each zone full-width **row** bands:
  `{startRow: row, startCol: 0, rows, cols: grid.cols}` (:681–684). Its live consumers apply zone commits
  (:521–545, iterating `rowBase = (startRow+offset)*cols + startCol`) and build `qDayByZone` cell lists
  (:1357–1377, `cells.push(row * cols + col)`). By contrast
  `work-orders.ts#coverageColumnSlices` (:985–1009) assigns each zone a **column** slice
  `{c0, c1}` over `grid.cols` (`zone.acres / orderAcres` fractions), used by `rasterizeOrderCoverage`
  (:1018+). On top of that, the coverage grid is a synthesized square from `order.acres` (:956–967),
  not the 200×809 m field. Hence `zoneProgress`/`committedZones` and `qDayByZone` can refer to different
  cells, so the agent cannot reconcile "zone covered" with "zone quality" at 1 m. Fix: one canonical zone
  layout shared by both paths, derived from the real field geometry.
- **`get_zone_detail` cell listing is not the zone's cells (prior F2, still present).**
  `src/farmbench/tools/registry/observability.ts:1315–1329` builds `totalCells = widthCells*heightCells`
  and returns `Array.from({length: totalCells}, (_, i) => ({cellIdx: i, zoneId}))` — every field cell is
  labelled with the requested zone id, ignoring `zoneStripsForField`. This is the only per-cell zone view
  an agent has, so it is actively misleading: an agent cannot verify that a zone's 20 acres map to the
  correct 80,900 of 161,800 cells. Fix: derive cells from `zoneStripsForField` and paginate them.
- **No cumulative tick counter** (see `05-tick-cadence.md`): the agent can observe per-tick stats and nightly
  closes but cannot count 1,460 grid applications from state.
- **Fixed-seed probe not re-run:** per operator constraint, no dispatcher probe or test was executed; all
  evidence here is static. The "1,460 ticks" guarantee is verified by the wiring chain and calendar
  constants, not by an observed season.

## How to fix

- Implement a single `zoneCellsFor(field, zones, cellM)` helper (from `zoneStripsForField`) used by
  `applyZoneCommitDeltas`, `closeNightChunks`, `coverageColumnSlices`/`rasterizeOrderCoverage`, and
  `get_zone_detail`; pass real field geometry into `advanceWorkOrder`.
- Add `gridTickCount`/`nightCloseCount` to `get_grid_status.lod` and assert 1,460/365 in a season test
  (when permitted).
- Keep `qDay` → `gridQualityFactorFor` → harvest settlement as the authoritative evidence path; no change
  needed there.

## Evidence chain

`grid-tick.ts#gridQualityFactorFor:274` → `crop-completion-harvest.ts:658` → `scoring` state;
`grid-tick.ts#zoneStripsForField:681` vs `work-orders.ts#coverageColumnSlices:1001`;
`observability.ts:1326`. **source-verified**.
