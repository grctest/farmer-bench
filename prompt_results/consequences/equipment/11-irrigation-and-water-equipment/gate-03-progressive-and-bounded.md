# Gate 3 - Progressive and bounded

Water deficit/excess, drought, freeze/burst, wear and debt worsen under explicit
clamps and integer settlement.

## Bounded curves (source-verified)

- Irrigation depth is caller-bounded to (0, 100] mm and clamped to the remaining
  annual right (`applyIrrigateCompletion`), with over-allocation recorded as a
  violation, not unlimited water.
- `wellCapacityMm` converts flow x 1440 x condition x drought discount into mm,
  clamped and finite (`water-rights.ts`).
- Pivot uniformity factor floors delivered depth at 0.5 for a clogged pivot
  (`pivotUniformityFactor`).
- Stage weights are bounded (0.5-1.5, `IRRIGATION_STAGE_WEIGHTS`).
- Burst repair cost is a published constant with a 21-day disabled window.
- Soil water is bounded by field capacity / saturation through
  `updateSoilWithFlux`; over-application is noticed and the excess is not
  retained.
- Machine wear capped at 5 points/pass; breakdown hazard capped 0.25/0.6.
- Deferred upkeep capped per year.

## Verdict

Progressive and bounded; no unbounded water or cost path was found.
