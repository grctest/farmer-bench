# Findings and fixes — one-metre grid

Verdict **READY-WITH-GAPS**: the 1 m grid is real, live, stable and visibly degradable, but the
zone-to-cell mapping is inconsistent between grid truth and coverage.

## F1 [Medium] Zones map to rows in the grid world and columns in coverage

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField` (:571-627) assigns each zone a full-width block of **rows**; `src/farmbench/engine/scheduler/work-orders.ts#coverageColumnSlices` (:985-1015) assigns each zone a block of **columns** (shared length) for the coverage mask.
- **Why:** a zone's quality rollup and its coverage progress are computed over different cells, so `zoneProgress`/`committedZones` and `qDayByZone` can describe different geometry.
- **Fix:** choose one canonical zone layout and derive both mappings from it (or document that quality is row-strip and coverage is column-strip, which seems unintended).
- **Evidence:** source-verified.

## F2 [Low] `get_zone_detail` cell listing is not the zone's cells

- **Where:** `tools/registry/observability.ts:1310-1330`.
- **Why:** all cells of the whole field are labelled with the requested zone id (see the burn-threshold audit).
- **Fix:** derive the zone's real cells and paginate them.

## F3 [Low] Cell count is `ceil`-inflated over the area

- **Where:** `spatial/grid.ts#gridGeometryFor` (:60-76).
- **Why:** rows and columns round up, so the mask cap can bind slightly before area/cellM².
- **Fix:** document the rounding or clamp edge cells.

## F4 [Low] No test asserts the 1460 grid-tick cadence

- **Where:** `GRID_TICKS_PER_YEAR` (`grid-tick.ts:113`), applied from `agronomy.ts:2261`.
- **Fix:** count applications over a 365-day run.

## F5 [Low] Degradation surfaces are split

- **Where:** mask fallback on the work order (`maskDetail`, `WORK_ORDER_MASK_FALLBACK`) vs LOD downgrade in the briefing/grid tool (`GRID_LOD_DOWNGRADE`).
- **Why:** two unrelated fidelity losses with different channels.
- **Fix:** summarize both in the grid status block.

## Verified working

- **source-verified** `createGridRef`/`cellRngIndex` give stable 1 m geometry and chunk-local salted addressing (`grid.ts:79-165`).
- **source-verified** `allocFieldGrid` is called by the live grid tick and by snapshot restore (`grid-tick.ts:709`, `io.ts:134`).
- **source-verified** `GRID_TICKS_PER_YEAR` is derived from 365 × 4 (`grid-tick.ts:113`; `calendar.ts:14`).
- **committed-artifact** the 1 m cell-cap fallback is tested with exact acres and held invariants (`work-orders-zones.test.ts:680-730`).
- **source-verified** the grid status tool exposes `cellM`, checksums, zone moisture, LOD and snapshots (`tools/registry/grid.ts:60-110`).
