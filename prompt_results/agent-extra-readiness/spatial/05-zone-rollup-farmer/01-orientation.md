# Stage 1 — Orientation (before the agent acts)

**Question (prompt §3.1):** under a fixed seed, does the agent see per-zone soil/crop state,
zone acreage, field quality and the NAV breakdown before it acts?

**Docs consulted:** `lat.md/engine-support.md#Zones and spatial readers` (zone fan-out,
pagination, zone NAV and spatial health readers connect realism data to reports);
`lat.md/scoring.md#Schema, observation and NAV` (provider surface and observations project
the state that settlement prices); `lat.md/spatial-realism.md#Field zones` (zone acres/shape
and share constraints); `lat.md/simulation.md#Phase clock` (read-only tools callable in all
phases, night rejects mutations).

## What works (source-verified)

- **Zone identity, acres and crop stand are in the default observation.** The field
  projection in `src/farmbench/engine/observe.ts#buildObservation` (`:4418-4437`) maps every
  `field.zones` entry to `{ id, acres, soilWaterMm?, standStage, gddAccrued, gddTarget,
  status }`. `HOLDING`/`account` views are sourced from settled state, not caller input.
- **`get_zone_detail` is reachable and paginated.** `src/farmbench/tools/registry/observability.ts#getZoneDetail`
  (`:1221-1379`) returns per-zone `acres`, `cropId`, `yieldPotentialPct`, `pestLevel`,
  `diseaseLevel`, `progress`, prescriptions, a cell cursor (`limit` ≤ 25) and a sensor note.
  It is the enabling tool named by zone-scope refusals in `registry-work-orders.ts:167-181`.
- **Zone acreage share is published.** `src/farmbench/engine/field-zones.ts#describeFieldZones`
  (`:528-564`) computes `sharePct = zone.acres / field.acres`, and `get_management_zones`
  (`tools/registry/advanced-systems.ts#managementZonesTool`, `:2766+`) flattens field/zone/
  acres/share via `describeManagementZoneSeam` (`crop-zones.ts:1618`).
- **NAV breakdown is a tool with zone lines.** `get_nav_breakdown`
  (`tools/registry/observability.ts:1448-1517`) returns `basis`, `totalCents`, `components`,
  both holding/forced basis sections and a paginated `zones` section sourced from
  `zoneGrowingLines(state)` (`:1474-1477`). Input keys for these tools are accepted by
  `tools/input-schema-fallbacks.json` (`get_grid_status`, `get_zone_detail`,
  `get_nav_breakdown` have key allow-lists), and `gridToolEntries` is wired into the registry
  at `tools/registry.ts:51,135`.

## What is broken or missing for an agent

- **Field/zone quality is not in the default observation.** Neither `observe.ts` (grep: no
  `qDay`/`gridQuality` in the field projection) nor `observe-views.ts#...` carries
  `fieldQDay`/`qDayByZone`; the only consumers of `gridQualityFactorFor` are settlement
  explain helpers (`observe-views.ts:3003`, `crop-completion.ts:1429`,
  `crop-completion-harvest.ts:658`). To see quality the agent must make a separate
  `get_grid_status` call.
- **The tool that carries quality does not advertise it.** `get_grid_status`'s description
  (`tools/registry/grid.ts:143-144`) promises "grid geometry, live LOD/checksum/cache
  telemetry and work-order coverage" — it never names field quality. The values exist in
  the response only under `liveGrid.lod.fieldQDay` and `liveGrid.lod.qDayByZone`
  (`:118-119`), so an agent following the description has no reason to read them.
- **Zone lines cannot be reconciled to the NAV.** `get_nav_breakdown` shows `zoneGrowingLines`
  values (`zone-observability.ts:151-261`), which are computed by
  `refusedGrowingValueCents(zoneStand, zone.acres)` (`:138,189,214,230`) with **no grid
  quality factor**. Actual NAV uses `zoneCropValues`, which multiplies by the zone quality
  factor (`realism/zone-nav.ts:50-64`). The displayed zone lines and the scored total use
  different formulas; the agent cannot verify the rollup from the breakdown.
- **`get_zone_detail` has no quality/valuation line.** Its returned keys (`:1339-1371`)
  include soil/crop/prescription/cell data but not `qDayByZone`, zone value or burn summary,
  even though `state.gridQuality.fields[field.id].qDayByZone` is live state.

## How to fix

1. Extend `observe.ts#buildObservation`'s field `zones` projection with the published
   `fieldQDay`/`qDayByZone` values (or a bounded `{ quality, asOf }` note) read from
   `state.gridQuality`, so orientation requires no hidden extra tool call.
2. Update `tools/registry/grid.ts#get_grid_status` description to name "closed field/zone
   quality (`fieldQDay`, `qDayByZone`)" and lift those two fields out of `lod` into a
   top-level quality block.
3. Make `zoneGrowingLines` apply the same `gridQualityFactorFor(state, field.id, zone.id)`
   factor used by `zoneCropValues`, or publish a `qualityFactor` column on each zone line
   so `sum(zoneLine.valueCents × factor)` reconciles to `totalCents`.
4. Add `qDayByZone`/`zoneValueCents` to `get_zone_detail`'s `data` alongside `acres`.

**Evidence:** source-verified — chains
`buildObservation:4418-4437`, `getZoneDetail:1221-1379`, `get_nav_breakdown:1448-1517 →
zoneGrowingLines:151-261`, `get_grid_status:49-132 → qDayByZone:118-119 →
qDayRollup (grid-tick.ts:1482)`. No runtime probe (per operator constraint).
