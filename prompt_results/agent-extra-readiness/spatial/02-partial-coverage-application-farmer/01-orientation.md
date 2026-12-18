# Stage 1 — Orientation under `--seed 1`

**Question:** before requesting a half-field pass, does the agent see coverage masks, zone
acreage and setback geometry?

**Docs read:** `README.md` (one realism mode, 1 m grid, 1–6 zones), `lat.md/spatial-realism.md`
(Field zones / Grid truth), `lat.md/tool-catalog.md` (Observation and memory),
`lat.md/weather.md` (Field weather), `lat.md/scheduler.md` (Coverage and zones),
`lat.md/spatial-internals.md` (Coverage masks).

## What works (source-verified)

- **Zone acreage and geometry are public.** `src/farmbench/tools/registry/observability.ts#getZoneDetail`
  (order 1.6, phase `*`, read-only) returns `acres`, `cropId`, `pestLevel`, `diseaseLevel`,
  `prescriptions`, `grid` (`cellM`, `widthCells`, `heightCells`, `totalCells`) and a 25-row
  page of `cells` for a named `zoneId` (observability.ts:1221–1372). Zone ids are exactly
  what the work verbs ask for (`field-work.ts#ZONE_SCOPE_PROPERTIES`, :240–278).
- **Strip geometry and headland are public.** `src/farmbench/tools/registry/grid.ts#gridToolEntries`
  (`get_grid_status`, order 1.7, phase `*`, read-only) exposes `strips.zones[].{startRow,
  startCol, rows, cols, coveredCells}` and `headlandRows`, plus `liveGridSummary` with
  `zoneMoistureMm`, `cellM`, `checksum`, `lod.qDayByZone` (grid.ts:49–132). That is enough to
  identify "half the field" as one of two full-width strips.
- **Setback geometry reaches the spray readout.** `engine/observe.ts#buildObservation`
  publishes `distanceToSensitiveM` and `bufferM` on the field spray-label projection
  (observe.ts:437–438), derived from `application-constraints` and field state, and zone
  stress alerts are surfaced by `engine/observe-views.ts:5034–5040` via
  `zoneBriefingAlerts` (`realism/zone-observation.ts#zoneBriefingAlerts`).
- **Work-order zone truth is observable.** `zoneWorkOrderSlice` adds `zoneId`,
  `zoneProgress`, `doneAcres` and a bounded `coverageNote` to work orders in observation
  (observe.ts:1983–1988; observe-views.ts:2080–2081, 4861).
- **The opening farm already has two zones per field**, so "half a field" is directly
  expressible as one zone: `lat.md/crops.md` notes
  `src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField` materializes two opening
  zones on every field (`crops.md:7`).
- **Single-mode config is fixed.** `engine/run-config.ts#SPATIAL_DEFAULTS` is
  `cellM: 1, zonesEnabled: true, gridEnabled: true`, stamped by `createRun`, so a `--seed 1`
  run always has zone and grid truth available (`lat.md/architecture#Rulesets and comparability`).

## What is broken or missing for the agent

- **No per-cell worked mask or blocked-buffer count is exposed.** `get_grid_status`
  deliberately gives geometry, `activeOrders` and `dirtyZones` but never a mask
  (grid.ts:143–144, :187+), and `coverageNote` is documented as "never a per-cell mask"
  (observe.ts:1987). The agent cannot see which *cells* a pass worked before requesting it,
  nor which cells a buffer would block.
- **`get_zone_detail` does not expose the local nutrient or burn truth the agent is supposed
  to verify.** Its `data` block contains `acres`, `pestLevel`, `diseaseLevel`, `prescriptions`,
  `grid` and cell ids, but no `zoneSoils` N/P/K and no `sprayDamage`
  (observability.ts:1336–1371). `get_soil_report` is a lab-test history reader
  (tools/registry/observe.ts#get_soil_report, :905–994), not a live per-zone soil readout.
- **No tool argument expresses "half of this zone at 2×" as a worked fraction.**
  `workedFraction` is absent from `tools/input-schema-fallbacks.ts` and from the field-work
  zone-scope schema (`field-work.ts#ZONE_SCOPE_PROPERTIES`); the agent can only target whole
  zones. Polygon coverage is opt-in and no live `advanceWorkOrder` caller passes
  `polygonCoverageMaskingEnabled`/`coverageGeometryFromFieldEnabled` (grep: only
  `work-orders.ts:433–434,1238–1242` and `run-config.ts`), so there is no default-path
  polygon producer.

## Fix

- Add a bounded per-zone `workedCells`/`headlandCells`/`blockedBufferCells` summary to
  `src/farmbench/tools/registry/grid.ts#liveGridSummary` (geometry-only today), sourced from
  `engine/spatial/coverage.ts#coverageMetadata` and the setback mask.
- Add `zoneSoils.{nitrogen,phosphorus,potassium}KgHa` and `sprayDamage` to
  `src/farmbench/tools/registry/observability.ts#getZoneDetail`'s `data` block so the agent
  can verify the local effect after the pass.
- Either add an explicit `workedFraction` argument on the partial-application work-order
  tools (and thread it into `effectData`), or document that the agent-visible granularity is
  whole zones and align the docs' "worked area" promise with that.

**Evidence:** source-verified (no runtime probe; see README).
