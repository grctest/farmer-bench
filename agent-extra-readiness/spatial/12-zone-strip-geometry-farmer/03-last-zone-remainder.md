# Stage 3 — Last-zone remainder

## Question

Does the final zone take the leftover rows so no cell is dropped or duplicated — and is that remainder correct when the last zone is tiny?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell addressing and hashing` (lines 13–17) requires a canonical cell address independent of layout, so two zones must never claim the same cell. The `zoneStripsForField` docblock (`grid-tick.ts:238-244`) says "the last zone takes the remainder rows" and "a zone squeezed to zero rows contributes no cells." `lat.md/scheduler.md#Coverage encoding and zone commits` requires `assertCoverageInvariants` to keep runs sorted and non-overlapping.

## What works

- Strips are laid out as contiguous, ordered, full-width bands: `row` advances monotonically (`grid-tick.ts:252,275`), so within the builder there is no overlap and no in-range violation. `sp12-strips.ts` measured `overlapCells: 0`, `inRange: 10000` for all six cases.
- When zone acres sum exactly to field acres, the remainder equals the last zone's true share: 70/30 → 30 rows; 50/50 → 50 rows.

## What is broken or missing for an AI agent

- **The remainder is not the last zone's share.** `grid-tick.ts:258-260` sets `rows = max(0, rows - row)` for the last zone, ignoring `zone.acres`. Consequences measured at seed 1 on a 100×100 grid:
  - `50 / 0.001` acres (last zone = 0.001% of field): last zone gets **50 rows / 5000 cells**, not ~0.
  - `70 / 20` acres on a 100-acre field: last zone gets **30 rows** for a 20-acre share.
  - single zone of 70 acres on a 100-acre field: it gets **100 rows / 10,000 cells**.
- No cell is dropped or duplicated, which is precisely the problem: the "remainder" silently converts headland and rounding slack into worked last-zone cells. A squeezed last zone is the opposite of neutral.
- Rounding slack for non-last zones is also absorbed by the last zone, so a 1/3–1/3–1/3 split on a 100-row grid gives the last zone 34 rows with no documented disclosure.

## Fix

1. Replace the last-zone branch at `grid-tick.ts:258-263` with the same share-based formula used for other zones; add the integer remainder to the last zone only after subtracting headland rows (`fieldAcres - Σ zoneAcres`), and clamp to remaining rows.
2. Return headland geometry alongside strips (new result field, e.g. `headland: [{startRow, rows, cols}]`) so callers can distinguish "unworked" from "last zone".
3. Add a regression test asserting a 0.001-acre last zone yields `[]` and that the headland band is exactly the 49.999-acre remainder.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField:252-276` (last-zone rows at 258–260, `row += rows` at 275); live callers `closeNightChunks` (`grid-tick.ts:564`) and `liveGridSummary` (`observability.ts:429`); probe `sp12-strips.out` cases "headland 70/20", "single zone 70 of 100", "tiny LAST 50/0.001".
