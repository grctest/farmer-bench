# 02 — Proportional mapping: acres drive row counts, not equal splits

## Intent

`lat.md/spatial-realism.md#Field zones`: "`zoneStripsForField` maps acres to
full-width row strips with largest-remainder rounding, leaving remainder rows at
the tail as headland." The brief asks whether 70/30 acres produce roughly 70/30
rows rather than 50/50.

## Source trace

`src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField` (638):

1. **Weights** (645–653): each zone's acres is clamped to `[0, fieldAcres]`;
   non-finite becomes 0. `weightTotal` is summed and rejected if it exceeds
   `fieldAcres + ZONE_ACRES_TOLERANCE`.
2. **Usable rows** (656–661):
   `usableRows = min(rows, floor(rows * weightTotal / fieldAcres))`.
   When zones fill the field, `usableRows === rows`; when they do not, the tail
   rows are headland.
3. **Exact shares** (663–666): proportional to `weightTotal`, not to field acres
   (`usableRows * weight / weightTotal`).
4. **Largest remainder** (667–684): floor each share, then hand the remaining
   rows to the zones with the largest fractional parts (ties broken by zone
   order).
5. **Strips** (685–699): contiguous full-width bands in zone order
   (`startCol: 0`, `cols: field.grid.cols`); zero rows produce `[]`.

The live callers of `zoneStripsForField` are `closeNightChunks` (1364),
`applyZoneCommitDeltas` (527), `zoneSoilRowsForField` (710), the
`get_grid_status` tool (`tools/registry/grid.ts:69`) and the dashboard
observation reader. The live Night-close path calls `qDayRollup` over these
strips (grid-tick.ts:1489).

## Probe evidence (seed 1 constants)

`probes/probe-02-strip-geometry.seed1.ts` / `.out`:

| Field | Zones | Rows | Result |
|---|---|---|---|
| 128 m × 64 m (64 rows) | 28 / 12 ac of 40 (70/30) | 64 | `Z-01: 45`, `Z-02: 19` (70.3% / 29.7%) |
| 100 m × 10 m (10 rows) | 28 / 12 ac of 40 (70/30) | 10 | `Z-01: 7`, `Z-02: 3` (exact) |
| 200 m × 809 m (809 rows) | 28 / 12 ac of 40 | 809 | `Z-01: 566`, `Z-02: 243` (70.0% / 30.0%) |

`probes/probe-03-live-dispatcher.seed1.ts` / `.out` (live dispatcher, planted
winter wheat, `advance_one_day`): the 809-row seed-1 field with 28/12 acres
gives `Z-01: 566 rows / 113,200 cells`, `Z-02: 243 rows / 48,600 cells`, and
the Night close writes `qDayByZone` for both zones. `probes/probe-05` produces
the same geometry through the public `define_management_zones` tool.

## What works

- Row counts track acreage shares closely (largest-remainder rounding is at
  most one row off exact).
- Full-width strips are contiguous and paid for once per cell (0 overlaps in
  probe 2; `coveredDistinctRows === coveredRows`).
- Both the live tick and the public observability tool read the same builder,
  so displayed geometry cannot drift from the geometry used in rollups.

## What is broken or missing

- No defect in the proportional mapping itself.
- The opening seed-1 field is an equal split (`20/20 ac`, 405/404 rows), so the
  default seeded run does **not** exercise uneven weighting unless the agent
  calls `define_management_zones` or a probe rewrites the zones (see F-06).
- `lat.md/spatial-realism.md` names largest-remainder rounding, but no doc or
  test states the tie-break and rounding-to-nearest-row trade-off in agent
  terms; a test that asserts exact 70/30 shares on an arbitrary row count would
  be brittle. A tolerance-based regression test (row share within 1 row of
  `rows * acres / fieldAcres`) is the safer contract.

## Fix

- No code change required for the mapping.
- Add a committed seed-1 reference scenario with a deliberately uneven split
  (e.g. 28/12 ac) so the default evidence path exercises proportional
  weighting.
- Add a property-style test over random row counts and 2..6 zone weights:
  sum of rows equals `usableRows`, each zone is within 1 row of its exact
  share, and strips never overlap.
