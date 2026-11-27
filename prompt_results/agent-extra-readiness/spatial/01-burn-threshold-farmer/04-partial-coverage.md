# Stage 4 — Partial coverage

Question: is `workedFraction` used so unworked cells do not dilute worked-cell burn?

## Source-verified measurement

`src/farmbench/engine/spatial/coverage.ts#workedFraction:92-99` returns the share of mask cells equal to 1. `src/farmbench/engine/scheduler/work-orders.ts:1004-1023` uses it in `advanceWorkOrder` to cross-check `impliedAcres = workedFraction(mask) * order.acres` against acres-exact `doneAcres` within a one-cell tolerance; the result is used only for a `WORK_ORDER_MASK_FALLBACK` note, not to weight quality.

`src/farmbench/engine/spatial-nutrients-spray-health.ts#coverageCappedRate:492-507` scales a partial pass rate by `min(1, workedFraction)`: `coverageCappedRate(2, 0.5) = 1`. That deliberately prevents a double-rate half-field from depositing double concentration on the covered half.

The rollup is the dilution seam: `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:779-788` builds `cellsByZone` from **all strip cells** (`:706-719`, `:782-785`) and calls `qDayRollup`, whose zone mean is the arithmetic mean of every cell (`spatial-nutrients-spray-health.ts:1208-1213`).

## Runtime probe [runtime-probed]

`pure.ts`:

- `workedFraction([1,1,0,0]) = 0.5`; `workedFraction([1,1,1,1]) = 1`.
- `qDayRollup({small:[0.3,1] @10 ac, large:[1,1,1,1] @90 ac})` → `{small: 0.65, large: 1, field: 0.965}`.
- Worked-only variant `{small:[0.3], large:[1,1,1,1]}` → `{small: 0.30, field: 0.93}`. The unworked `1` cell diluted the burned cell by 0.35.

## Verdict

**Broken for the audit lens (F2).** Worked fraction is measured and used for mask sanity and rate capping, but never passed into the quality rollup, so a burned half-field's zone quality is averaged with the clean half. The acreage weighting of zone means is correct; the within-zone averaging is not.

## Fix

Extend `qDayRollup` with an optional `workedCellsByZone` mask; average only worked cells when present, and pass the rasterized work-order mask from `advanceWorkOrder` into `applyGridTickToState`/`closeNightChunks`. Keep headland neutral (quality 1) only for unworked area that never received an application. Add the `[0.3,1] → 0.30` case as a regression test.
