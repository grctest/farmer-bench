# 03 — Last-zone remainder: no cell dropped or duplicated

## Intent

The brief asks whether the final zone takes the leftover rows so that no cell is
dropped or duplicated. `lat.md/spatial-realism.md#Field zones` defines the
actual rule as **largest-remainder rounding** with tail rows as headland.

## Source trace

`src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField` (663–699):

- `exact[i] = usableRows * weight[i] / weightTotal`.
- `allocation[i] = floor(exact[i])`.
- `remainder = usableRows - sum(allocation)`.
- Zones are ranked by fractional remainder (`exact - floor`) descending, with
  index order as the tie-break; each receives one row while `remainder > 0`.
- Rows are handed out sequentially from `row = 0`, so every row in
  `[0, usableRows)` belongs to exactly one zone; rows `>= usableRows` are
  headland.

So the implementation does **not** lock the entire remainder to the final zone;
it assigns each leftover row to whichever zone has the largest fractional
share. In practice on 70/30 fields the final zone often takes the remainder,
but that is a consequence of the fraction, not a guarantee.

## Probe evidence

`probes/probe-02-strip-geometry.seed1.ts` / `.out`:

- 28/12 ac on 809 rows: exact `566.3 / 242.7` → floor `566 / 242`,
  remainder 1 → `Z-02` (fraction 0.7) gets it → `566 / 243`. Sum = 809.
- 28/8 ac (36/40) on 64 rows: `usableRows = 57`; exact `44.333 / 12.667` →
  floor `44 / 12`, remainder 1 → `Z-02` (0.667) gets it → `44 / 13`.
  Sum = 57, and rows 57..63 remain headland.
- 28/12 ac on 10 rows: exact `7 / 3`, no remainder.
- For every case: `coveredRows === coveredDistinctRows`, `overlaps: 0`.

`tests/unit/engine/p1-spatial-realism.test.ts` includes a regression test
("zone strips never give the last zone the headland or another zone rows") that
asserts the tail is not handed to a zone and tiny zones can be `[]`.

## What works

- Total allocated rows always equal `usableRows`; no gap or double assignment
  inside the covered range.
- Headland tail rows are never assigned to a zone, so "last zone gets the
  headland" cannot happen.
- Rounding is deterministic (stable zone order tie-break), so replays match.

## What is broken or missing

- The brief's phrasing ("does the final zone take the leftover rows") does not
  match the implementation's largest-remainder policy. The behavior is sound
  and matches `lat.md/spatial-realism.md`, but it should be documented and
  tested explicitly as largest-remainder so an agent does not assume the final
  zone always absorbs the remainder on every row count.
- No test pins the tie-break rule for equal fractions (e.g. equal zone acres on
  an odd row count gives the extra row to the earlier zone). Probe 1 shows this
  on the opening 20/20 field: 809 rows → `405 / 404`.

## Fix

- Document the exact largest-remainder rule and tie-break in
  `lat.md/spatial-realism.md#Field zones`.
- Add a unit test for an odd row count with equal zone acres asserting the
  deterministic tie-break, and a test for a 36/40 layout asserting the extra
  row goes to the largest fraction rather than the last index.
