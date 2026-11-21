# Zones / grid

Scope: zone truth attachment, grid geometry/kernels, zone work orders, coverage masks, RLE/run caps and legacy fallback, and agent observability of zones/grid.

## Reachable

- Realism opening attaches **one** zone (`Z-01`, 40 ac) plus `gridRef` and `zoneSoils` to `F-001`; standard emits no zones key (`scenario.ts:377-390`, `attachRealismZonesToField` at `:206`, `buildGridRefForField` at `:241`). Probe (realism, cellM 1): `zoneCount:1, zoneIds:["Z-01"], gridRef.cellM:1, widthCells:200, heightCells:809, hasZoneSoils:true`.
- Grid geometry: `createGridRef` (`spatial/grid.ts:45`), `CHUNK_CELLS=64` (`:16`), `cellRngIndex` (`:140`), `DirtyChunks` (`:194`), `hashCells` (`:274`); layer names/channels at `spatial/layers.ts:23,36` and `allocFieldGrid` at `:97`. Probe: a 40 ac/1 m field is 161,800 cells / 4 chunks.
- `get_zone_detail` (`tools/registry/observability.ts:194`) works with the real zone id: probe `Z-01 → OK`, `acres:40, cellsTotal:161800, cells:25 (page), grid:{cellM:1,...}`. It pages at 25 cells and never dumps the raster. It now falls back to `field.managementZones ?? []` (`:234`).
- `get_grid_status` (`:362`) pages at 25, returns `gridRef` plus `liveGrid` (checksum, moisture mean, per-zone moisture) when the tool context carries a grid world. Probe via dispatcher ticks: `liveGrid:{cellM:1, checksum:"abe18038", moistureMm:140.25…, zoneMoistureMm:{"Z-01":…}}`.
- Zone fan-out is wired: `parseZoneScope`/`planPlantFanout`/`planHarvestFanout` (`zone-fanout.ts:35,141,190`) are called by the planting/harvest work-order tools; `zoneCropValues` (`realism/zone-nav.ts:19`) is delegated to by scoring (`scoring.ts:542`); `buildZoneAlerts` (`zone-observability.ts:420`) feeds observation and the zone-alert tool; wake/quiet helpers (`realism/zone-observation.ts:58,72,90`) are called by clock/dispatcher/phase-advance.

## Partial / not reachable

- The docs advertise "up to 6 zones/field" (`lat.md/spatial-realism#Field zones`), but the canonical opening always attaches exactly one zone. Multi-zone truth requires tool/system work not exercised by simply passing the realism flags — **needs runtime confirmation** for whether any public tool actually creates `field.zones` beyond one.
- `coverageGridForOrder` (`scheduler/work-orders.ts:626`) returns `null` when the 1 m grid exceeds `WORK_ORDER_MASK_CELL_CAP=100_000` (`:596`). Probe (40 ac): `cellM=1 → null (161,874 cells over cap, permille fallback)`, `cellM=5 → 6,561 cells true mask`, `cellM=10 → 1,681 cells true mask`, `cellM=20 → null`. So at the prompt's `--cellM 1`, the true cell-mask coverage path is **unreachable** for an ordinary 40-acre field.
- Work-order coverage cellM is decoupled from run config: `createWorkOrder` defaults `coverage.cellM` to 10 (`work-orders.ts:369`), and the zone tool defaults its caller-supplied `cellM` to 10 (`registry-work-order-zones.ts:257-259`). Nothing threads `runConfig.spatial.cellM` into the order.
- `get_management_zones` still reads only `field.zones` via `describeFieldZones` (`field-zones.ts:450,469`); under `standard` a `precision_grid` soil test's `managementZones` are invisible. This is v2 PA-4 (still open). By contrast, `get_zone_detail`'s managementZones fallback means v2 NEW-2 appears **fixed in the current tree** — verify with a standard soil-test probe if it matters.
- `liveGrid` is null in a session whose grid world has no entry (e.g. opening state, or a state ticked by the facade default world). It becomes populated only after dispatcher-driven ticks (`probe5`).

## Classification

**Partial.** Zone/grid truth is real, capped, and observable, but 1 m coverage masks are capped out, the opening has only one zone, and one reader still uses the wrong seam.

## Sources

- Design: `lat.md/spatial-realism#Field zones`, `#Grid truth`, `#Grid snapshots`; `lat.md/spatial-internals#Cell addressing and hashing`, `#Coverage masks`, `#Level of detail`; `lat.md/engine-support#Zones and spatial readers`.
- Code: `src/farmbench/engine/spatial/grid.ts#createGridRef`, `#CHUNK_CELLS`, `#cellRngIndex`, `#DirtyChunks`, `#hashCells`; `src/farmbench/engine/spatial/layers.ts#LAYER_NAMES`, `#QUALITY_CHANNELS`, `#allocFieldGrid`; `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder`, `#WORK_ORDER_MASK_CELL_CAP`, `#WORK_ORDER_MASK_RUN_CAP`, `#rasterizeOrderCoverage`; `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; `src/farmbench/engine/zone-fanout.ts#parseZoneScope`; `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues`.

## Probe evidence

`probe1` opening-state + tool reads; `probe3` cap/mask matrix and bounded `get_zone_detail` page; `probe5` live-grid summary after dispatcher ticks.
