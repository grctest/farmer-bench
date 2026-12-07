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
