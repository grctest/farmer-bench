# 04 — Headland exclusion: leftover rows are never in a strip or double-counted

## Intent

`lat.md/spatial-realism.md#Field zones`: "zone acres may exceed field acres by
at most `ZONE_ACRES_TOLERANCE = 0.01`; the unworked remainder is headland via
`headlandAcres`" and `zoneStripsForField` leaves "remainder rows at the tail as
headland". `lat.md/spatial-internals.md#Grid IO` documents `headlandMask` and
`workedMean` for excluding headland in other rollups.

## Source trace

`src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField`:

- `usableRows = min(rows, floor(rows * weightTotal / fieldAcres))` (656–661).
  When the zone total is below field acres, the final
  `rows - usableRows` rows are allocated to no zone.
- Strip start rows are contiguous from 0 and stop at `usableRows`; nothing
  references rows `>= usableRows`.
- `closeNightChunks` builds zone cell lists only from zone strips (1364–1386)
  and passes those cell lists to `qDayRollup` (1489); the field mean is the
  acreage-weighted mean of **zone means only**, so headland rows do not enter
  the field quality rollup.
- `zoneSoilRowsForField` (701–733) leaves headland row entries `undefined`,
  and `updateDirtyChunks` falls back to scalar field soil for those rows (1006).
- `get_grid_status` (`tools/registry/grid.ts:74–116`) computes
  `headlandRows = grid.rows - coveredRows` and exposes it per field.

## Probe evidence

`probes/probe-02-strip-geometry.seed1.ts` / `.out`:

- 128×64 grid, 28/8 ac of 40 (36 ac zoned):
  `Z-01 startRow 0 / rows 44`, `Z-02 startRow 44 / rows 13`,
  `coveredRows 57`, `coveredDistinctRows 57`, `uncoveredRows 7`, `overlaps 0`.

`probes/probe-03-live-dispatcher.seed1.ts` / `.out` (seed-1 809-row field):

- 28/8 ac: strips `Z-01 566 rows`, `Z-02 162 rows`; `headlandRows: 81`;
  `qDayByZone` still has both zones; no crash or missing rollup.

## What works

- The strip builder itself has units of a full field when `weightTotal <
  fieldAcres`; `usableRows` reflects the zoned share and the tail is untouched.
- Headland rows never appear in a zone strip, so they cannot be double-counted
  between two zones or inside a zone mean.
- `get_grid_status` reports the excluded row count explicitly.
- `qDayRollup`'s field mean is computed over zone acres only, so headland does
  not dilute or inflate field quality.

## What is broken or missing

- **F-03 (Low) — dead published helper.** `src/farmbench/engine/field-zones.ts#headlandAcres`
  (58) is cited in `lat.md/spatial-realism.md#Field zones`, but a scan of
  `src/` finds no live caller; `describeFieldZones` recomputes the same value
  inline at `field-zones.ts:552` (`Math.max(0, field.acres - total)`). A
  documented helper that nothing calls is a maintenance trap.
- `headlandRows` is an integer row count, while the rest of the engine prices
  headland in acres (`headlandAcres`). The tool exposes `headlandRows` only,
  so the agent cannot directly compare the headland area in acres without
  multiplying by row area; `define_management_zones` returns `headlandAcres` at
  configuration time, but `get_grid_status` does not.
- Whole-field readers such as `gridMoistureMean` include headland rows by
  design (they are whole-field means), so a reader must not mistake
  `moistureMm` for a zoned worked mean. This is not a bug, but it is a doc
  nuance worth making explicit.

## Fix

- Make `describeFieldZones` call `headlandAcres(field.acres, zones)` (the
  helper already handles validation) and add a test that either exercises it
  through `describeFieldZones` or remove the public helper and its doc anchor.
- Include `headlandAcres` alongside `headlandRows` in the `strips` object
  returned by `liveGridSummary` (compute from the same `field.acres` /
  `weightTotal`), so the agent sees both units.
- Add a regression test that lowers zone acres below field acres and asserts
  every zone strip's last row is `< usableRows`, `headlandRows > 0`, and the
  field `qDay` equals the acreage-weighted zone mean (excluding headland).
