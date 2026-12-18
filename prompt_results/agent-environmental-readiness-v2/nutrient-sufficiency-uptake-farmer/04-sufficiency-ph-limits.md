# Stage 4 - Sufficiency and pH limits on growth

Re-audit, static only. No runtime probe was run.

## What works (source-verified)

- `nutrientSufficiency` is `min(1, actual/demand)` and returns 1 at zero demand
  (soil.ts:818-828); `applyCropNutrientUptake` applies Liebig `min` over N/P/K
  (crop-nutrients.ts:258-305), so one deficient nutrient limits the stand
  regardless of the others.
- `phQualityFactor` prices pH: 1 inside the 6.0-7.0 band, -0.3 per pH unit
  outside it, floored at 0.7 (soil.ts:751-763).
- On the whole-field path both fold into the daily quality product:
  `nutrientQuality * phQualityFactor(soil.ph)` (agronomy.ts:2017-2019), which
  `advanceCropStandTick` accumulates and `seasonQualityIndex` averages into
  `cumulativeQuality` (phenology.ts:782-827, 1027-1060). Harvest settles
  `yieldPotentialPerAcre x cumulativeQuality` (yield.ts:18-34;
  crop-completion-harvest.ts:676-679).
- The published profile names the limiting nutrient and the pH band
  (nutrient-demand.ts:684-774; observability.ts:2639-2647).

## Gaps for an agent

- **Zoned stands get no nutrient or pH quality.** `advanceAllZones` is called
  with no quality (agronomy.ts:2123-2170), so `advanceZoneTick` uses
  `nutrientQuality: 1` (crop-zones.ts:800-820), and zoned harvest never applies
  grid `q_day` (crop-zone-commit.ts:633-639). In the scored mode sufficiency and
  pH do not cap yield. C1.
- **The pH layer in the grid is written but never read.** `layers.ph` is
  mirrored from zone soil (grid-tick.ts:1032-1034) but no kernel consumes it;
  `phQualityFactor` has only the agronomy consumer (grep). C1.
- **The published sufficiency ratio is miscalibrated**: cumulative uptake over
  full-season potential at yield scale 1, no thermal progress, no forward
  demand (nutrient-demand.ts:724-774; M2).
- **Two pH-adjacent penalties still lack a combined view**: pH quality sits
  inside stand quality while lime staleness is a separate `soil-grading`
  limiter (agronomy.ts:2019; observe-views.ts:3174-3214; L6).
- P/K burn channels are effectively unreachable at one-year pool sizes
  (spatial-nutrients-spray-health.ts:81-91, 274-293; L3).

## Verdict

**Functional only on the unzoned scalar path.** The sufficiency and pH math is
correct and settles into yield there, but the default zoned path bypasses it
entirely, so the agent cannot actually buy yield with nutrients in a scored
season.
