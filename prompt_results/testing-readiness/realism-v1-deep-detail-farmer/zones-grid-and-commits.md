# Zones, grid truth, coverage, and zone commits

Docs: `lat.md/spatial-realism.md#Field zones`, `#Grid truth`, `#Grid snapshots`; `lat.md/spatial-internals.md#Coverage masks`, `#Cell kernels`; `lat.md/scheduler.md#Coverage and zones`, `#Coverage encoding and zone commits`.

Source: `src/farmbench/engine/spatial/grid-tick.ts`, `spatial/layers.ts`, `field-zones.ts`, `scheduler/work-orders.ts`, `scheduler/zone-commit.ts`, `tools/registry/observability.ts`, `tools/registry/grid.ts`.

## Runtime-probed (seed 1, `play` CLI)

### Zones

`get_management_zones {}` returned two zones on `F-001` (40 acres): `Z-01` 20 acres, yield potential 113%, soil class B; `Z-02` 20 acres, 87%, B - source `"zones"`, 50% share each, no crop.

### Grid status

- At opening (before any tick), `get_grid_status {}` returned geometry only: `cellM 1, widthCells 200, heightCells 809, chunkCells 64`, `liveGrid: null`, `snapshotLayers: []`, `total: 1`. A `null` live summary (not an error) is the documented behavior when the world has no entry yet (`grid.ts#liveGridSummary`).
- After advancing one phase, the same call returned a live summary:
  - `cellM 1`, `checksum "6764c273"`, `liveChecksum "b657016d"`, whole-field moisture mean 139.31 mm, `zoneMoistureMm {Z-01: 139.30, Z-02: 139.32}`.
  - `lod`: ladder `[1,5,10]`, `degraded: false`, `estMB 17.9`, `cells 161800`, `chunks 52`, `fieldQDay 1`, `qDayByZone {}`.
  - `strips.zones`: `Z-01` 405 rows x 200 cols (81,000 cells), `Z-02` 404 x 200 (80,800 cells), `headlandRows: 0`.
  - `cache`: scope `world-2`, version 1, bumps 1.
- The two checksums differ mid-day by design: `checksum` is the archive checksum refreshed at Night close, `liveChecksum` hashes live bytes immediately (`lat.md/spatial-realism.md#Grid truth`). An agent comparing them mid-day should not read that as corruption.

### Zone detail

- `get_zone_detail {zoneId:'Z-01'}` returned the zone record plus `cells: [{cellIdx:0..24, zoneId:'Z-01'}]`, `cellsTotal: 161800`, `nextCursor: 25`.
- `get_zone_detail {zoneId:'Z-99'}` returned `ZONE_NOT_FOUND`.

`cellsTotal` is the whole field's cell count, and every cell row is labelled with the requested zone id regardless of its actual position (`tools/registry/observability.ts`, the inline `get_zone_detail` handler: `totalCells = gridRef.widthCells * gridRef.heightCells`, then `Array.from({length: totalCells}, (_, cellIndex) => ({cellIdx: cellIndex, zoneId}))`). Z-01 physically covers rows 0..404; the query labels rows 405..808 as Z-01 too. This is finding R6-1.

Also in that handler: when `fieldId` is omitted it scans all fields and returns the first field that has the requested zone id. Zone ids are field-local (`Z-01` on every field), so on a multi-field farm the same query silently answers for field 1 only. This is finding R6-2.

## Source-verified

- 1..6 zones per field (`FIELD_ZONES_MAX`), yield potential clamped 0..200, zone acres may exceed field acres by at most `ZONE_ACRES_TOLERANCE = 0.01`; `createFieldZones` is the single atomic writer for `zones`, `zoneSoils` and `zoneHistories` (`field-zones.ts`, `lat.md/spatial-realism.md#Field zones`).
- `zoneStripsForField` maps acres to full-width row strips with largest-remainder rounding; the remainder stays headland (runtime result above: 405 + 404 rows, 0 headland).
- Grid: 18 SoA layers plus weights/accumulators; by default only N/P/K, moisture and compaction are read/written, and `q_day` closes at Night from running-day accumulators (`lat.md/spatial-realism.md#Grid truth`). Night is a real fourth kernel slice.
- Coverage masks: `WORK_ORDER_MASK_CELL_CAP = 100_000`, `WORK_ORDER_MASK_RUN_CAP = 512`, `MAX_COVERAGE_COLS = floor(sqrt(100_000)) = 316` (`work-orders.ts:896-907`).
- `coverageGridForOrder` synthesizes a square grid from `order.acres` at the order's `cellM` and returns `null` once `grid.cells > 100_000` (`work-orders.ts:942-978`). At 1 m a 40-acre order is 161,874 cells, so the opening field always takes the documented permille fallback rather than the true cell-mask path. At 5 m the same field is 6,475 cells and the mask path is used. This is recorded as R6-3 (Info).
- `assertCoverageInvariants` accepts both legacy permille bands and true mask runs, checks lexicographic order and rejects same-row/cross-row overlaps (`lat.md/spatial-internals.md#Coverage masks`).
- `zoneFactor(legacyFactor, fraction) = legacyFactor ** fraction` (`zone-commit.ts:34-37`). Runtime probe: for legacy factors 0.5, 0.6, 0.8, 0.9 and 1.2 and zone fractions 0.2/0.3/0.5, the product over zones equalled the legacy factor to 12 decimals in every case. `zoneFactor(0, 0.5) = 0`; a non-positive legacy factor is returned unchanged.
- `applyZoneCompletion` checks the idempotent commit bit first and returns the identical state reference on a re-commit; proportional effects apply only to `ZONE_COMMITTABLE_OPS` (till, mulch, roll, weed, stone_pick, bale_straw), with stone_pick/bale_straw acting only on the final zone (`zone-commit.ts:57-212`).

## Verdict

- zone writes: **guarded** (atomic writer)
- grid truth: **guarded** (live 1 m raster, zone strips, LOD not degraded, rollup cache scoped)
- zone commits: **guarded** (composition probed exactly)
- zone observability: **not trustworthy** (R6-1, R6-2)
- coverage cell-mask path: **unreachable at 1 m on normal fields** (R6-3, documented fallback)
