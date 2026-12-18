# Stage 1 — Orientation

Question: under realism, does the agent see the field's zones and their crop state before it acts?

## What works (source-verified)

- `lat.md/spatial-realism.md#Field zones` and `lat.md/crops.md#Crop development` promise per-zone
  soil, crop stand and yield potential. The engine delivers: `ZoneState` carries `cropStand`,
  `standStatus`, GDD and yield potential (`src/farmbench/engine/state/realism-contracts.ts#ZoneState`).
- `src/farmbench/engine/observe.ts#buildObservation` projects per-zone crop truth into every
  `FieldObservation.zones` entry:
  `observe.ts:1082-1091` declares `zones: { id, acres, soilWaterMm?, standStage?, gddAccrued?, gddTarget?, status? }[]`
  and `observe.ts:4418-4440` fills `standStage = zone.cropStand.stage`,
  `gddAccrued/gddTarget` and `status = zone.standStatus`. The public `get_observation` tool is the
  live read surface for this (`lat.md/tool-catalog.md` → `src/farmbench/tools/registry/observe.ts`
  `get_observation` at order 0). Live chain: `buildObservation` → `FieldObservation.zones` →
  `get_observation`.
- `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` (`scoring.ts:1469` live caller) values
  zone stands as the finer growing-book truth; `get_nav_breakdown` exposes `zones` lines
  (`src/farmbench/tools/registry/observability.ts:1496` via `zoneGrowingLines`). So per-zone value
  is observable too.

## What is broken / missing

- **`get_zone_detail` misreports zone crop state (Medium, finding F2).**
  `src/farmbench/tools/registry/observability.ts#get_zone_detail` (`:1224-1375`) returns
  `cropId: zone.cropId ?? field.cropStand?.cropId` and
  `stage: field.cropStand?.stage ?? null` (`:1344-1345`). For a zoned field the live per-zone
  stand is `zone.cropStand` (`crop-zones.ts#plantZone` writes it at `:576-600`;
  `#advanceZoneTick` mutates its stage/GDD at `:831-842`). The zone-detail read therefore shows
  the *whole-field* stand stage and never publishes `zone.cropStand.stage`, `gddAccrued`,
  `gddTarget`, `cumulativeQuality` or `zone.standStatus`. On a heterogeneous (mixed-crop) field
  the `cropId` can also be the field rollup rather than the zone's own crop. Live chain:
  `get_zone_detail` tool → `observability.ts:1344-1345` → falls back to `field.cropStand` instead
  of `zone.cropStand` → agent sees wrong stage while `get_observation` has the right one.
- **`get_zone_detail` fabricates cell membership (Medium, finding F2).**
  `observability.ts:1310-1314` builds `cells = Array.from({length: totalCells}, (_, i) =>
  ({cellIdx: i, zoneId}))` — every cell is labelled as belonging to the requested zone, even on a
  1 m grid where real zone strips come from
  `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField`. Pagination (`:1315-1316`) then
  pages these fabricated rows. An agent cannot trust zone cell scope from this read.
- Per-zone quality/cell-scoped info is not in this read either (it publishes `pestLevel`,
  `diseaseLevel`, `progress` but not the grid quality per zone), though that is secondary to the
  crop-lens focus.

## How to fix

- In `src/farmbench/tools/registry/observability.ts#get_zone_detail`, read
  `zone.cropStand?.stage`, `zone.cropStand?.gddAccrued`, `zone.cropStand?.gddTarget`,
  `zone.cropStand?.cumulativeQuality` and `zone.standStatus`; fall back to field stand only when
  `zone.cropStand === undefined` (same rule as `zoneCropValues`). Use `zone.cropStand?.cropId`
  ahead of `zone.cropId`/field rollup.
- Replace the fabricated `cells` array with real membership from `zoneStripsForField`/gridRef
  (or omit `cells` when no grid world is available) so the published `cellIdx` set is truthful.
- Add a read-level test asserting `get_zone_detail.stage === zone.cropStand.stage` on a two-crop
  zoned field.

## Evidence / caller chain

- `observe.ts#buildObservation` (`:4418-4440`) ← `get_observation` — per-zone state IS observable.
- `observability.ts#get_zone_detail` (`:1224`, `:1310-1316`, `:1344-1345`) — per-zone detail read
  publishes field-level stage and synthetic cells; no live caller chain needed (it is itself the
  public tool surface defect).

## Resolved since prior audit

- Prior report F5 ("zone detail cell listing mislabels cells") is confirmed still present and
  broadened here to include the field-level `stage`/`cropId` fallback.
