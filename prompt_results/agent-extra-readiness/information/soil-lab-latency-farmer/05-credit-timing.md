# Stage 5 — Credit timing

Question: is `soilTestNitrateCredit` applied only after the result is available?

## What works

- `src/farmbench/engine/soil-test.ts#settleSoilTestNitrateCredits` skips any test with an existing `nitrateCreditSettlement` or `!soilTestResultAvailable(test, clock)`, computes the credit with active-growth attenuation, applies `min(creditedKgHa, measured − soil.nitrateNitrogenKgHa)` through `applyNutrientFlux`, and stamps `nitrateCreditSettlement` so it applies once (source-verified, lines 528–578).
- `soilTestNitrateCredit` returns `null` when bulk density is missing, all/nitrate analytes are invalidated, or composites are empty, and attenuates by age only under active growth (`freshnessFactor = 0.5^(age/halfLife)`), otherwise 1 (lines 485–527).

## What is broken or missing

- The Night owner is `src/farmbench/engine/strip-trials.ts#settleStripTrialsNight` (line 333), a strip-trial function that happens to settle soil credits; disabling or reordering that pass would silently stop the soil credit (F2).

## Evidence

- Source-verified: `soil-test.ts` lines 485–578; `strip-trials.ts` line 333; `finance-system.ts` Night chain.
