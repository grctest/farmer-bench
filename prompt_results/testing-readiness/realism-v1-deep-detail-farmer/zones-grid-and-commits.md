# Zones, grid truth, coverage and zone commits

Covers prompt sections 2 and 3.

## Zones and grid truth observability

| Capability | Evidence | Result |
|---|---|---|
| Starting field carries 2 zones (`Z-01`, `Z-02`), 1 m `gridRef` (`widthCells 200`, `heightCells 809`, `chunkCells 64`) | `runtime-probed` | reachable |
| `gridTickEnabled(state)` true for the opening realism state | `runtime-probed`, [grid-tick.ts](../../../src/farmbench/engine/spatial/grid-tick.ts#L612) | reachable |
| `get_zone_detail(fieldId, zoneId)` returns zone soil/stand/prescription/progress/grid/cells pagination | `runtime-probed` (code `OK`), [observability.ts](../../../src/farmbench/tools/registry/observability.ts#L1268) | reachable |
| `get_grid_status` returns `grids` + `liveGrid` geometry, checksum, zone strips and persisted snapshot layers | `runtime-probed` (code `OK`), [grid.ts](../../../src/farmbench/tools/registry/grid.ts#L139) | reachable (note: it lives in `tools/registry/grid.ts`, not `registry/observability.ts` as the prompt lists) |
| Grid geometry single-sourced in `gridGeometryFor`/`createGridRef` | [grid.ts](../../../src/farmbench/engine/spatial/grid.ts), `test-verified` | pass |
| Sharded/parallel Night close bit-identical | `tests/unit/parallel-determinism.test.ts` (0/1/2/4/8 workers), `test-verified` | pass |

Design references: [spatial-realism.md](../../../lat.md/spatial-realism.md), [spatial-internals.md](../../../lat.md/spatial-internals.md), [tool-plumbing.md](../../../lat.md/tool-plumbing.md#get-grid-status-entry).

## Work-order coverage masks and caps

- `coverageGridForOrder` synthesizes a square grid from `order.acres` at `coverage.cellM` (default 10), returning `null` above `WORK_ORDER_MASK_CELL_CAP = 100,000` cells: [work-orders.ts](../../../src/farmbench/engine/scheduler/work-orders.ts#L966).
- `encodeMaskRuns` emits merged row runs; over `WORK_ORDER_MASK_RUN_CAP = 512` the order falls back to legacy permille bands with `WORK_ORDER_MASK_FALLBACK_NOTE`: [work-orders.ts](../../../src/farmbench/engine/scheduler/work-orders.ts#L1130), [work-orders.ts](../../../src/farmbench/engine/scheduler/work-orders.ts#L1319).
- `assertCoverageInvariants` bounds run count/area, checks integer rectangles, sorted/non-overlap and lexicographic order: [work-orders.ts](../../../src/farmbench/engine/scheduler/work-orders.ts#L1491).
- Zone progress is acres-exact (`doneAcres`), zone column slices cannot overlap (`coverageColumnSlices`), and a zoned order completes when every zone reaches 100% even with headland: [work-orders.ts](../../../src/farmbench/engine/scheduler/work-orders.ts#L1182).
- Reachability limit (finding F5): a 1 m cell mask is only built when `acres × 4046.86 / cellM² ≤ 100,000`, i.e. **fields up to ~24.7 acres**. The 40-acre starting field at `cellM:1` returns `null` and uses permille bands (`maskDetail: 'cell-cap'`), while the default work-order coverage resolution is 10 m (`planForZoneRequest` fallback), so 1 m order masks are not reachable on normal fields without splitting below the cap. `runtime-probed` via `coverageGridForOrder` for 20/24.7/25/40 acres.

## Zone commits

- `zoneFactor(legacyFactor, fraction) = legacyFactor ** fraction`; committing zones in any order composes to the legacy whole-field multiplier: [zone-commit.ts](../../../src/farmbench/engine/scheduler/zone-commit.ts#L34).
- `applyZoneCompletion` is idempotent via `committedZones` (re-commit returns identical state/order), and applies proportional effects only for `ZONE_COMMITTABLE_OPS` (`till`, `mulch`, `roll`, `weed`, `stone_pick`, `bale_straw`): [zone-commit.ts](../../../src/farmbench/engine/scheduler/zone-commit.ts#L57).
- `applyProportionalFieldEffect` normalizes by the sum of zone acres so headland does not break composition; `stone_pick`/`bale_straw` apply only on the final zone: [zone-commit.ts](../../../src/farmbench/engine/scheduler/zone-commit.ts#L90).
- D/E-gated ops record `ZONE_COMPLETE` and delegate to `applyZoneDECommit`; the scheduler skips the legacy whole-field completion on zoned fields to avoid double application: [scheduler/index.ts](../../../src/farmbench/engine/scheduler/index.ts#L1155), [scheduler/index.ts](../../../src/farmbench/engine/scheduler/index.ts#L2660).
- Verified by `tests/unit/engine/work-orders-zones.test.ts` (zoneFactor composition, per-zone till residue, D/E no-side-effect, mask/run caps, scheduler zone completion) and `tests/unit/engine/zone-commit-grid-delta.test.ts` (half-field fertilizer/spray raster deltas), all 59 targeted tests passed.

## Status

- Outcome: **pass with findings** — zones/grid/commits are reachable and exact; F5 records the 1 m cell-mask cap reachability limit.
