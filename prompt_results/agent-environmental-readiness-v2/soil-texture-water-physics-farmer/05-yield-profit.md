# Stage 5 - Yield and profit

## Assessment

- Soil class reaches yield at planting, not at harvest: `#applyPlantCompletion`
  computes `soilClassYieldMultiplier(field.soilClass)`
  (`src/farmbench/engine/crop-completion.ts` lines 832-834) and bakes it into
  the stand's `yieldPotentialPerAcre` (lines 1055, 1146, 1243). Harvest then
  consumes `stand.yieldPotentialPerAcre` through `biologicalYield`
  (lines 1562-1568), so the class effect settles, but the previous report's
  "applied in harvest completion" wording was imprecise. Zoned planting
  applies the same table per zone
  (`src/farmbench/engine/crop-zones.ts` lines 518-529), and reads expose it in
  `observe-views.ts` line 3462 and `observability.ts` lines 1089-1092.
- The class table is catalog-backed with a provisional fallback (A+ 1.0,
  A 0.97, B+ 0.92, B 0.85, C 0.72; `src/farmbench/engine/soil-grading.ts`
  lines 17-88), and unknown classes are neutral. That means the invalid
  `soilClass: 'loam'` written by `lease_pasture` silently earns an A+ ceiling
  (see findings M10).
- Texture reaches yield through water: the water-quality channel
  (available-fraction floor and Ky ET factor, Stage 3), waterlogging through
  WFPS, trafficability delays, and irrigation retention (field capacity).
  Field capacity differs by up to 140 mm between sand and clay, so the same
  irrigation depth is retained differently and the same ET drawdown lasts
  longer on clay.
- No fixed-seed 365-day run was executed in this audit. The reference seeds
  are unprofitable in the committed baseline
  (`docs/reference/scripted-year-baseline.json`) - **committed-artifact** -
  so a profitable year is a real planning problem, not an assumed outcome.

## Assessment of the edge

The texture edge is real but narrower than the design suggests. Water holding,
irrigation retention and class ceilings do settle; infiltration excess and
runoff-driven losses do not carry texture. An agent can read texture, FC/WP and
irrigation capacity, choose crops and irrigation timing against them, and buy
parcels whose class now also sets texture - but it cannot observe expected
runoff, available-water fraction or a per-constant evidence status, and the
published "ET deficit" is a composite that mostly reflects the legacy
available-water fraction.
