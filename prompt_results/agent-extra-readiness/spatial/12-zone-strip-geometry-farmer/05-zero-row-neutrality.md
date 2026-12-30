# 05 — Zero-row neutrality: a squeezed zone contributes no cells and is neutral

## Intent

The brief's suspected seam: a squeezed zone yields zero rows and could silently
drop from rollups or skew a field mean. `lat.md/spatial-realism.md#Grid truth`
states "Empty zone strips are neutral (1) in
`[[src/farmbench/engine/spatial/layers.ts#zoneMean]]`, matching `qDayRollup`."
`lat.md/spatial-internals.md#Cell nutrient and spray health` repeats that
`qDayRollup` defaults empty inputs to 1.

## Source trace

- `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField` (686–690):
  `out[zone.id] = rows <= 0 ? [] : [{...}]`. A zone that receives zero
  rows is present in the map with an empty array (not dropped).
- `src/farmbench/engine/spatial/layers.ts#zoneMean` (249–272): when the loop
  counts zero cells it returns `1` (neutral), not `0` or `NaN`.
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup`
  (1216–1247): for every zone in `cellsByZone`, `cells.length === 0 ? 1 :
  mean`; the field mean is the acreage-weighted sum of those zone means.
  An empty zone therefore contributes `1 * zoneAcres` to the weighted mean
  rather than a zero or a division error.
- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean`
  (170–190) delegates to `zoneMean`, so tool reads and tick reads share the
  same neutral default.
- `get_grid_status` still lists the empty zone with an empty strip array
  (`tools/registry/grid.ts:75–90`), so the geometry is observable rather than
  silently missing.

## Probe evidence

`probes/probe-02-strip-geometry.seed1.ts` / `.out`:

- `qDayRollup({ Z-01: [0.2, 0.2], Z-02: [] }, { Z-01: 39.9, Z-02: 0.1 })`
  → `{ byZone: { Z-01: 0.2, Z-02: 1 }, field: 0.202 }`.
  The empty zone is neutral at 1 and its 0.1 ac share does not turn the field
  mean into 0.6 or 0.2.
- `fieldRollup([0.2, 1], [39.9, 0.1])` returns the same `0.202`.
- `zoneMean(field, 'moistureMm', [])` returns `1`.

`probes/probe-03-live-dispatcher.seed1.ts` / `.out` (live, seed 1):

- 39.99 / 0.01 ac on the 809-row field:
  `strips.zones.Z-02 = []`, `strips.zones.Z-01` covers all 809 rows,
  `headlandRows = 0`.
- Night close writes `qDayByZone = { Z-01: 0.974833, Z-02: 1 }`;
  `fieldQDay = 0.9748391246050596`, i.e. `(0.974833 * 39.99 + 1 * 0.01) / 40`,
  not a zeroed or crashed field.

## What works

- Zero-row zones do not crash the tick or strip builder.
- They do not get dropped from the rendered `strips` map: they appear as `[]`.
- They do not skew `qDayRollup` or `zoneMean`; both default to neutral 1.
- The live dispatcher preserves this behavior through `closeNightChunks` and
  `state.gridQuality`.

## What is broken or missing

- No functional defect in the neutral-default path.
- The direct `qDayRollup` helper is only called from `closeNightChunks`;
  `zoneMean` is called via `cachedZoneMean`. Both have live callers.
- UX nuance: a zero-row zone still carries its tiny acreage weight in
  `qDayRollup`, so `fieldQDay` is very slightly pulled toward 1 even though the
  zone has no measured cells. This is consistent with the documented contract
  ("empty inputs default to 1"), but the agent has no field-level flag saying
  "this zone is unmeasured" beyond `coveredCells: 0`/`[]` in `get_grid_status`.

## Fix

- No fix required for the neutrality contract.
- Optionally add an explicit `unmeasured: true` (or `coveredCells: 0`) marker
  per zone in the `get_grid_status` strip payload so downstream readers can
  distinguish "neutral because unmeasured" from "measured at 1", and add a
  regression test for `qDayRollup` and live `closeNightChunks` with an empty
  zone.
