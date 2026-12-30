# 01 — Tool exposure

**Stage:** are the paged zone/grid/herd read tools registered, routed and
callable from a fixed-seed run?

## Where the contract lives

- [`lat.md/engine-support.md#Zones and spatial readers`](/workspace/farmer-bench/lat.md/engine-support.md)
  names `paginate`, `zoneBriefingAlerts` and `shouldWakeEarlyForAlerts` as the
  agent-facing zone readers, and says the helpers are read-only readers, not
  settlement paths.
- [`lat.md/spatial-realism.md#Field zones`](/workspace/farmer-bench/lat.md/spatial-realism.md)
  fixes the world at 1–6 zones per field and a 1 m grid; every run is the
  single realism mode.
- The tool definitions are in
  [`src/farmbench/tools/registry/observability.ts#getZoneDetail`](/workspace/farmer-bench/src/farmbench/tools/registry/observability.ts:1265)
  (`name: 'get_zone_detail'`, line 1268),
  [`#getZoneAlerts`](/workspace/farmer-bench/src/farmbench/tools/registry/observability.ts:1671),
  [`src/farmbench/tools/registry/grid.ts#gridToolEntries`](/workspace/farmer-bench/src/farmbench/tools/registry/grid.ts:139)
  (`get_grid_status`) and
  [`src/farmbench/tools/registry/foundation.ts#get_herd_status`](/workspace/farmer-bench/src/farmbench/tools/registry/foundation.ts:1161).

## What the probe shows

`probes/probe-01-tool-exposure.seed1.ts` (output in
`probes/probe-01-tool-exposure.seed1.out`) on seed 1:

- `availableToolsForState(state, 'morning')` reports **520** tools.
- All five requested readers are present and `available: true`:
  `get_zone_detail`, `get_grid_status`, `get_zone_alerts`, `get_herd_status`,
  `get_nav_breakdown`.
- Each is callable through `invokeTool` and returns `ok: true` / `code: 'OK'`:
  `get_grid_status` → `{grids, total, nextCursor, snapshotId}`;
  `get_zone_detail` → `{... zoneId, cells, cellsTotal, nextCursor, pageAudit, grid, sensor}`;
  `get_zone_alerts` → `{alerts, total, nextCursor, types}`;
  `get_herd_status` → `{herds, poultryNextActions}`;
  `get_nav_breakdown` → `{... zones, zonesTotal, zonesNextCursor}`.
- Seed-1 world truth: 1 field (`F-001`, 40 ac) with **2 zones** (`Z-01`,
  20 ac), grid ref `200×809` at `cellM: 1`, 1 herd with 0 cohorts and 0
  individuals at start (`get_herd_status detail=cohort` still returns `OK`,
  because `ensureCohorts` builds the aggregate lazily).

The tools are phase-unrestricted (`phase: '*'`), `readOnly` for `get_grid_status`
and read-only by construction (`...state`, no mutation). `get_zone_detail`
requires `zoneId`; a zone id shared by two fields returns `VALIDATION_ERROR`
with `candidateFieldIds`, and an unknown zone returns `ZONE_NOT_FOUND`.

## Verdict

**PASS (exposure).** The paged zone/grid/herd read surface is registered,
routed and callable on a fixed-seed run, with the seed-1 grid and zones
present to page over.

