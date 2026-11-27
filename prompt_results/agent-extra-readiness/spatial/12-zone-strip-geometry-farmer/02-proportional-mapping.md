# Stage 2 — Proportional mapping

## Question

With zones of 70/30 acres, do strip row counts track acreage shares rather than splitting cells evenly?

## Intended contract (docs)

`lat.md/spatial-realism.md#Field zones` states zones carry their own acreage and that shape/acreage constraints decide correct strip weighting. `lat.md/scheduler.md#Coverage encoding and zone commits` says zone commits scale effects by covered acreage (`factor^(zoneAcres/orderAcres)`), so a 70/30 zone split must yield 70/30 of the raster work. The `zoneStripsForField` docblock (`grid-tick.ts:238-244`) promises "acres-proportional" full-width bands.

## What works

- For zones that sum to the field's acres, mapping is genuinely proportional. `sp12-strips.ts` on a 100×100 grid at seed 1: `Z1:70 → 70 rows, 7000 cells`; `Z2:30 → 30 rows, 3000 cells`; zero overlap and all 10,000 cells in range.
- Even 50/50 maps to 50/50 rows (the case the one existing wiring test covers at `tests/unit/engine/grid-tick-wiring.test.ts:709-730`).
- Non-last zones use `Math.floor(rows * clamp(acres/fieldAcres, 0, 1))` and clamp to remaining rows (`grid-tick.ts:257-263`), so rounding cannot overrun the grid.

## What is broken or missing for an AI agent

- Proportionality holds only for the **non-last** zones and only when zone acres sum to field acres. The last zone is assigned a remainder instead of its share (`grid-tick.ts:258-263`), so any mismatch between the cumulative share and the row cursor is dumped into the last zone (stages 3–4).
- Because `get_grid_status` omits row ranges (stage 1), an agent cannot verify 70/30 against the raster; it can only observe two nearly identical moisture means (`Z-70: 139.3488`, `Z-30: 139.3536` in `sp12-dispatcher.ts`), which do not reveal the weighting.
- The only shipped strip test asserts 32/32 rows; both requested test suites pass (12/12 and 17/17) while the 70/30, headland, and squeezed cases are untested.

## Fix

1. Compute every zone's rows from its own acreage share (`Math.floor(rows * zone.acres / fieldAcres)`), then assign the last zone its computed share plus any integer-rounding remainder **only after** headland is removed.
2. Add a seed-1 parametrized test over 50/50, 70/30, 70/20, single-zone, and squeezed-zone cases asserting row counts, covered-cell counts, zero overlap, and explicit headland rows.
3. Surface per-zone `rows` and `coveredCells` in `get_grid_status` so proportionality is checkable before `end_phase`.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField:245-278` (share at 257, last-zone branch at 258–263); `tests/unit/engine/grid-tick-wiring.test.ts:709-730`; `lat.md/scheduler.md#Coverage encoding and zone commits`; `lat.md/spatial-realism.md#Field zones`; probe `sp12-strips.out` (cases "even 50/50", "uneven 70/30").
