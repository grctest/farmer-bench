# Stage 3 - Beta-shaped uptake over thermal time

## What works (source-verified)

- `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes` returns per-crop,
  per-nutrient `(alpha, beta)` pairs and `#nutrientDemandForGddInterval`
  converts them to a normalized beta CDF over the elapsed GDD interval, so
  demand is stage-shaped rather than flat.
- `#cumulativeBetaUptake` and `#betaUptakePeak` are the published accumulation
  and peak helpers; `#cropUptakeBaseline` anchors gross seasonal demand and
  `#cropPotentialNutrientUptakeKgHa` scales it by realized yield.
- `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` is called in
  the live agronomy tick (`src/farmbench/engine/agronomy.ts` line 1433) with the
  stand and the tick's GDD, and it applies Liebig `min` sufficiency of the
  drawn N/P/K, burn factors and fruit-set.
- A missing crop profile throws `TypeError` rather than silently exporting
  zero, so a new crop cannot skip its demand profile.

## Gaps for an agent

- **The per-cell path creates N.** In
  `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell`
  (lines ~361-370) organic-matter mineralization
  `max(0, OM - 3) * 0.125` is added to the available pool with no organic-matter
  debit, while the field path debits the pool (capped at what exists). The cell
  path therefore manufactures nitrogen (Medium; the prompt's caveat).
- Uptake is per tick, but the demand curve is expressed per GDD interval; the
  two are consistent only if every tick supplies GDD, which it does - but a
  zero-GDD tick (frozen or waterlogged) silently draws no demand (correct) and
  the agent sees no "uptake paused" reason in the field readout (Low).

## Fix

Mirror the field path in the cell kernel: debit `activeOrganicNitrogenKgHa` (or
the cell's OM layer) by the mineralized amount, capped at what the cell holds,
or remove the mineralization credit from the cell path entirely.

## Verdict

**Reachable and functional**; one settlement path breaks conservation.
