# Zones, grid truth, coverage, and zone commits

Docs: `lat.md/spatial-realism.md#Field zones`, `#Grid truth`; `lat.md/spatial-internals.md#Coverage masks`, `#Cell kernels`; `lat.md/scheduler.md#Coverage and zones`, `#Coverage encoding and zone commits`.
Source: `src/farmbench/engine/spatial/grid-tick.ts`, `spatial/layers.ts`, `zone-fanout.ts`, `scheduler/work-orders.ts`, `scheduler/zone-commit.ts`, `tools/registry/observability.ts`, `tools/registry/grid.ts`.

## Observed (source-verified)

### Zones and grid

- 1..6 zones per field, yield potential 0..200, zone acres may exceed field acres by at most 1% (`FIELD_ZONES_MAX`, `ZONE_ACRES_TOLERANCE`), and `createFieldZones` is the single atomic writer for `zones`, `zoneSoils` and `zoneHistories` (`lat.md/spatial-realism.md#Field zones`).
- `zoneStripsForField` (grid-tick.ts:571+) maps zone acres to full-width row strips with largest-remainder rounding; remainder rows are headland.
- `applyGridTickToState` (grid-tick.ts:1499+) returns the state by reference when `gridTickEnabled` is false, so standard hashes are unchanged. It allocates a per-field grid through `ensureFieldGrid`, resolves LOD under a 256 MB default cap, and applies local field weather.
- 18 SoA float layers plus weights and six running-day accumulators exist; by default only N/P/K, moisture and compaction are read/written, and `q_day` closes at Night from accumulators (`lat.md/spatial-realism.md#Grid truth`).

### Coverage masks

- `WORK_ORDER_MASK_CELL_CAP = 100_000`, `WORK_ORDER_MASK_RUN_CAP = 512`, `MAX_COVERAGE_COLS` is derived (work-orders.ts:896-905).
- Above the cell cap `coverageGridForOrder` returns null and the permille fast path is used; above the run cap the legacy permille bands are used with a logged fallback (`lat.md/scheduler.md#Coverage encoding and zone commits`).
- `rasterizeOrderCoverage` recomputes from total zone progress each advance (no append, no double count); `assertCoverageInvariants` (work-orders.ts:1449) requires sorted, non-overlapping runs and rejects same-row/cross-row overlaps.
- Progress stays acres-exact (`progressPct = doneAcres / acres * 100`) regardless of mask path.

### Zone commits

- `zoneFactor(legacyFactor, fraction) = legacyFactor ** fraction` (zone-commit.ts:34-37), so committing every zone composes to the legacy whole-field multiplier (product of `factor^(acres_i/total)` = `factor`).
- `applyZoneCompletion` (zone-commit.ts:57) checks the idempotent commit bit first and is a strict no-op on re-commit; proportional effects only for `ZONE_COMMITTABLE_OPS` (till, mulch, roll, weed, stone_pick, bale_straw), with stone_pick/bale_straw only on the final zone.

### Observability tools

`get_zone_detail` is registered by `observabilityToolEntries` (observability.ts:1224) and `get_grid_status` by `gridToolEntries` (grid.ts:138) as a read-only `observe` entry at order 1.7. The grid tool caps rows at 25, exposes geometry and zone moisture means, never raster bytes, and rejects `limit > 25` with `BATCH_TOO_LARGE` (`lat.md/tool-plumbing.md#Grid observability tool`).

## Verdict

**Guarded**: zone writes are atomic, coverage invariants fail closed, caps fall back explicitly, and zone commits compose exactly to the legacy effect.
