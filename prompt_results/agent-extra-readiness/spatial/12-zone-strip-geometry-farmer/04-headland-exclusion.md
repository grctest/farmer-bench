# Stage 4 — Headland exclusion

When zone acres total less than field acres, unused rows stay unassigned at the tail and are never double-counted. `[SOURCE][RUNTIME]`

## Source

`grid-tick.ts:329-335` computes `usableRows = floor(grid.rows * weightTotal / fieldAcres)` capped at `grid.rows`, so only the zoned share of rows is allocated. The strip walk starts at `row = 0` and advances by allocated rows (`:355-365`), leaving `[usableRows, grid.rows)` to the headland. `io.ts#headlandMask:137-145` marks worked cells separately for roll-ups. `[SOURCE]`

## `--seed 1` probe [RUNTIME]

Zones 40 and 40 acres on a 100-acre, 100-row field → 40 + 40 assigned rows and `20` headland rows. No strip covered a headland row.

## Verdict

PASS — headland exclusion is correct and deterministic.
