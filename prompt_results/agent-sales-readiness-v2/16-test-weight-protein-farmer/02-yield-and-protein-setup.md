# Stage 2 - Yield and protein setup: `yieldPotential` and nitrogen into the season's quality outlook

## What the loop needs

The season's potential should combine yield with quality: nitrogen supply should raise protein (within a band) without being silently ignored, and the quality term should reach the harvested lot.

## Source trace

- `src/farmbench/engine/yield.ts#yieldPotential` = `catalogMaxYield x soilClassMultiplier x plantingFitness x seedQuality x populationFactor` - yield-only by construction.
- Quality enters immediately downstream: `src/farmbench/engine/yield.ts#biologicalYield(potential, dailyQualityProduct)` multiplies the accumulated daily quality product (`src/farmbench/engine/phenology.ts#dailyQualityProduct`), and harvest settlement calls it (`crop-completion-harvest.ts:604-609`).
- Nitrogen supply: `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` and the N stress factor in the same file; soil pools move through `src/farmbench/engine/soil.ts#applyNutrients`.
- Protein: `src/farmbench/engine/crop-operations.ts:619-665` records `field.proteinInputs` after each nitrogen pass, using the same response surface as harvest.

## What works

- Yield potential is deliberately yield-only, and quality is applied as a separate multiplicative product - so a stressed crop loses yield without double-counting the same stress in both places.
- Nitrogen applications are persisted per pass with a cumulative effective-N and soil supply, so protein is a function of the real N program.

## What is broken or missing

- There is no protein yield cost or benefit: `yieldPotential` never sees protein, and over-applying N does not reduce yield, only the malting band acceptance. That is realistic enough for this lens, but means the only N penalty is the band failure.
- The harvest fallback (`crop-completion-harvest.ts:762-772`) recomputes protein from the cumulative raw rate with a single timing uplift, while the stored value came from per-pass uplifts (`crop-operations.ts:639-649`). If `field.proteinInputs.proteinPct` is ever absent, the recomputed protein can differ from what the field projection showed (F-16-03).

## Fix

Persist the effective (uplift-weighted) N on `field.proteinInputs` and use it in both places; or make harvest read only the persisted `proteinPct`.
