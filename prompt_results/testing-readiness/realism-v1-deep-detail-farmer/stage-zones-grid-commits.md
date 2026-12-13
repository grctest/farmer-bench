# Stage: zones, grid truth, coverage and zone commits

Docs: `lat.md/spatial-realism.md`, `lat.md/spatial-internals.md`,
`lat.md/scheduler.md` (Coverage and zones; Coverage encoding and zone commits),
`lat.md/crops.md` (Soil).

## Zones and grid truth

- Zone bounds: `FIELD_ZONES_MAX = 6` and `ZONE_ACRES_TOLERANCE = 0.01`
  (`src/farmbench/engine/field-zones.ts`, cited in `lat.md/spatial-realism.md:13`).
  `createFieldZones` is the single atomic writer for `zones`, `zoneSoils` and
  `zoneHistories`, so a rejected plan cannot leave half-updated state.
- Grid geometry: `gridGeometryFor` is the single authority for rows/cols/cells at
  1/5/10 m, and `CHUNK_CELLS = 64` (`spatial/grid.ts`, `lat.md/spatial-internals.md:21`).
  Cell RNG addresses pack `offset * 256 + salt`, so different layer uses never
  share a counter address.
- Grid tick gate: `gridTickEnabled` requires a field with both zones and a grid
  ref (`lat.md/spatial-realism.md:5`). Since 1 m/zones/grid are the only mode,
  every field built by the scenario path takes the grid path; `scenario.ts`
  materializes two opening zones (`buildOpeningStripZonesForField`,
  `lat.md/crops.md:7`).
- Quality closes at Night from running-day accumulators, not from the six `q*`
  rasters (`lat.md/spatial-realism.md:21`), so a dropped zone write shows in
  `gridLiveChecksum` immediately.
- LOD: `decideLOD`/`enforceLOD` coarsen `1 -> 5 -> 10` under a 256 MB cap and a
  downgrade always carries a warning (`lat.md/spatial-internals.md:33-41`).

## Coverage masks and zone commits

- Masks are bounded by `WORK_ORDER_MASK_CELL_CAP = 100_000` and merged runs by
  `WORK_ORDER_MASK_RUN_CAP = 512`; beyond the run cap the legacy permille bands
  are used with a logged fallback. `assertCoverageInvariants` checks sorted,
  non-overlapping runs (`lat.md/scheduler.md:39-41`).
- `doneAcres` stays authoritative; the mask is cross-checked within
  `max(4 cells, 1% of acres)` (`lat.md/spatial-internals.md:59`).
- `zoneFactor(factor, fraction) = factor ** fraction`
  (`src/farmbench/engine/scheduler/zone-commit.ts:54-57`). Composition over
  zones is exact: `prod factor^(a_i/A) = factor^(sum a_i/A) = factor`.
  `applyProportionalFieldEffect` normalizes each zone's share by the covered
  fraction, so committing every zone equals the legacy whole-field multiplier
  even when zones leave a headland remainder (`:105-118`).
- `applyZoneCompletion` checks the idempotent commit bit first and returns the
  identical state reference on a repeat (`:71-80`), and only the six
  `ZONE_COMMITTABLE_OPS` apply an agronomic effect; D/E-gated ops record
  coverage + `ZONE_COMPLETE` only (`lat.md/scheduler.md:41`).

No defect was found in the composition maths. One input-validation gap: a
negative `legacyFactor` is returned unchanged rather than rejected
(`zone-commit.ts:55-57`), although no current caller passes one. See RVF-07.
