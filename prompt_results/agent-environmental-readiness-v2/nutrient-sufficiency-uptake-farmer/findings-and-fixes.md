# Findings and fixes - nutrient sufficiency and uptake

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## Medium-High

### MH1. Urea rain-before-incorporation is hard-coded to zero at completion

- Evidence: `src/farmbench/engine/crop-operations.ts` line 510,
  `rainMmBeforeIncorporation: 0` in the fertilizer completion path;
  `src/farmbench/engine/nutrient-timing.ts#ureaIncorporationEfficacy` drops
  unincorporated urea to 0.55 once 15 mm of rain has fallen, and
  `#ureaIncorporationEfficacyFromHistory` exists with no production caller
  (grep-verified). The prompt's caveat records this.
- Impact: the agent is over-credited for unincorporated urea after rain, so the
  N retention factor and the resulting yield are optimistic exactly in the
  risky case the rule models.
- Fix: at completion, derive rain from the field's persisted weather history
  (`precipMmBeforeDay(history, applicationDay, 7)`) and pass it; alternatively
  accept a validated caller value with the documented ignored-args policy.

## Medium

### M1. Per-cell uptake path credits organic-matter mineralization without a debit

- Evidence: `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell`
  (lines ~361-370) adds `max(0, soil.organicMatterPct - 3) * 0.125` to available
  nutrients; the field path (`src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`)
  debits the soil pool capped at what exists.
- Impact: the cell path creates N out of nothing and breaks the mass-balance
  discipline the field path enforces.
- Fix: debit `activeOrganicNitrogenKgHa` (capped at the current pool) by the
  mineralized amount in the cell path, or delete the credit there and rely on
  the field-level mineralization.

## Low

### L1. No stage-aware "uptake paused" reason in the field readout

- Evidence: demand draws zero on zero-GDD ticks (frozen/waterlogged), and the
  observation shows GDD but not why uptake stalled.
- Fix: publish `uptakePausedReason` (`frozen`/`waterlogged`/`no-stand`) beside
  the sufficiency readout.

### L2. Sufficiency is a lagging ratio

- Evidence: `nutrientSufficiency` compares actual uptake to demand after the
  fact; the yield product has already compounded when it drops.
- Fix: add a forward read of remaining seasonal demand vs pool
  (`cropPotentialNutrientUptakeKgHa` minus drawn) to the nutrient status.

### L3. Two pH-adjacent penalties with no combined view

- Evidence: `phQualityFactor` in the agronomy fold and `limeStalenessYieldFactor`
  in harvest grading.
- Fix: show both in one soil-grading split (see the soil-class audit M2).

## Checked and working

- Beta-shaped demand over GDD draws real pools in the live tick.
- Liebig `min` sufficiency and pH quality gate growth and settle into yield.
- Product conversion is boundary-validated and posts to the soil pool.
- Harvest export is pool-capped and returns residues.
- A paired physiology counterfactual lens exists.
