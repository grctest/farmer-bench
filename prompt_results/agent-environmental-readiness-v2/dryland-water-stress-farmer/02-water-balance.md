# Stage 2 — Water balance

Does each day update soil water with infiltration, evapotranspiration and
drainage rather than holding moisture constant?

## What is supposed to happen

`lat.md/land-water.md`: a daily soil-water balance with infiltration (texture
and organic matter), gravity/tile drainage, and ET limited by available water.

## What the code does

`src/farmbench/engine/soil.ts#updateSoilWithFlux` (lines 518-659):

- infiltration capped by `infiltrationCapacityMm(texture, organicMatter) * hours`;
- runoff = precip − infiltrated;
- gravity drainage from water above field capacity, scaled by
  `drainageRetentionFactor` and `hoursScale`;
- tile drainage bounded above the tile floor;
- `evapotranspiration = min(waterAfterDrain - wiltingPointMm, et0Mm)` clamped ≥ 0;
- water clamped to `[wiltingPoint, fieldCapacity]`;
- soil temperature relaxed toward air temperature (0.3 factor);
- nitrogen mineralization, denitrification and `nitrateLeachingKgHa` computed
  and applied with `assertNutrientMassBalance`.

## What works

- Moisture is genuinely updated, not held constant; ET is capped at plant-available water, so a dry spell forms a deficit naturally.
- Drainage, runoff and ponding are all state-dependent and mass-checked.
- Leaching is tied to drainage (`nitrateLeachingKgHa`, soil.ts:492) and
  denitrification is netted out first to avoid double-counting N loss.

## Gaps for an AI agent

- `hoursScale = min(1, hours/24)` and a per-tick (quarter-day) call mean drainage
  is only partially advanced per tick; the agent's mental model of "daily"
  balance does not match 4 sub-steps unless it knows the tick cadence.
- Infiltration uses `hours` when supplied but defaults to a flat 50 mm cap when
  not (`infiltrationCapacityMmForEvent ?? 50`), a hidden fallback.

## Fix direction

- Document the per-tick cadence in field status; make the no-hours fallback
  explicit rather than a magic 50.
