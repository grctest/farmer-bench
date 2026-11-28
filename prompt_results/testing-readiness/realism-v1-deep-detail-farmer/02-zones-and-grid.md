# 02 — Zones, grid truth and observability tools

**Docs:** `lat.md/spatial-realism.md`, `lat.md/spatial-internals.md`. **Source:** `engine/spatial/grid.ts`, `grid-tick.ts`, `layers.ts`; `engine/zone-fanout.ts` (exists, imported by `registry-work-orders.ts:72`, `registry-work-order-planting.ts:70`, `registry-work-order-harvest.ts:28`); `engine/realism/zone-nav.ts`, `zone-observation.ts`, `engine/zone-observability.ts`; `tools/registry/observability.ts:1080` (`get_zone_detail`), `tools/registry/grid.ts:82` (`get_grid_status`), `persistence/grid-snapshots.ts:156` (`getGridStatus`). Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| `get_zone_detail` | registered at `registry/observability.ts:1080` | reachable |
| `get_grid_status` | registered at `registry/grid.ts:82`, seam `grid-snapshots.ts:156` | reachable (wrong citation) |
| Zone-based work orders | `zone-fanout.ts` imported by three work-order registries | wired |
| Coverage masks / caps | `scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP`/`#WORK_ORDER_MASK_RUN_CAP`/`#assertCoverageInvariants` present | guarded |
| RLE/run caps + legacy fallback | in spatial layers/grid | guarded |

## Verdict

**REACHABLE.** All cited symbols present. F-1 records only the `get_grid_status` citation drift; the prior "zone-fanout.ts missing" half is now fixed.
