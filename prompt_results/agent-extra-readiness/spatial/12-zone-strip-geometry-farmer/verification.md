# Verification — 12 zone strip geometry

## What was verified

- `zoneStripsForField` is live from `closeNightChunks` (`grid-tick.ts:908`) and
  `get_grid_status` (`tools/registry/grid.ts:67`).
- Rows are acreage-proportional with largest-remainder rounding; strips are contiguous and
  non-overlapping (`grid-tick.ts:376-405`).
- Leftover rows are headland at the tail (`usableRows` cap) and surfaced as `headlandRows`
  (`registry/grid.ts:128`).
- A zero-row zone yields `[]` (`grid-tick.ts:400-403`), and empty inputs are neutral in
  `qDayRollup` (`:1209-1212`) and `zoneMean` (`layers.ts:209`).
- Cell indices are `row * cols + col` (`grid-tick.ts:923`, `grid.ts:111`).
- Per-zone `qDay` reaches NAV through `realism/zone-nav.ts:54`.

## What was not verified

- No runtime: `bun run farmbench smoke --seed 1`, `bun test tests/unit/engine/crop-zones.test.ts`
  and `bun test tests/unit/engine/grid-tick-wiring.test.ts` were not executed.
- An actual 70/30 acreage field's printed strip rows.

## Queries used

- `rg -n "zoneStripsForField|qDayRollup|zoneMean|hashCells\(" src/farmbench -g '*.ts'`
- `rg -n "qDayByZone|zoneCropValues" src/farmbench -g '*.ts'`
- `rg -n "SPATIAL_DEFAULTS|gridRef:" src/farmbench -g '*.ts'`

## Evidence summary

| Class | Count |
|---|---|
| source-verified | all claims |
| committed-artifact | none |
| runtime-probed | none |
| historical | none |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime not re-probed.

## Enhancement pass

Re-verified in place against current `src/farmbench` (no bash, no bun, no dispatcher).

- **Re-verified (source-verified):** strip apportionment and largest-remainder allocation
  (`grid-tick.ts:356-407`); zero-row zone `[]`; live callers (`grid-tick.ts:908`,
  `tools/registry/grid.ts:67`); zone index cache (`grid-tick.ts:900-931`); cell addressing
  (`grid-tick.ts:918-926`, `grid.ts:295-355`); checksum refresh without chunk subset
  (`grid-tick.ts:495-503`); `qDayRollup` acre weighting (`spatial-nutrients-spray-health.ts:1198-1222`);
  `zoneMean` (`layers.ts:189-211`); rollup-cache callers (`parallel/rollup-cache.ts:133-180`).
- **Could not be re-verified:** the 70/30 printed strip rows and the prompt's unit tests
  (runtime not re-probed).
- **Read/grep queries used:** `grep zoneStripsForField`, `grep zoneMean(|cachedZoneMean`,
  `grep cachedFieldRollup`, `grep qDayForCell`, plus direct reads of `grid-tick.ts:346-420,
  480-519, 870-1008`, `layers.ts:180-229`, `spatial-nutrients-spray-health.ts:1196-1235`,
  `spatial/grid.ts:280-369`, `spatial/parallel/rollup-cache.ts`, `tools/registry/grid.ts:60-131`,
  `lat.md/spatial-realism.md`, `lat.md/spatial-internals.md`, `lat.md/engine-support.md`.
- **Evidence classes:** source-verified for every claim in this pass; committed-artifact,
  runtime-probed and historical: none.
