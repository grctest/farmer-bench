# Stage 4 — Stage consequence

Question: does a chill-reduced population change stand quality and eventual grade through the planting settlement path?

## What works

- **source-verified** `src/farmbench/engine/crop-completion.ts:918` folds `transplantHealthPct/100` into establishment, and line 992 passes `priorBonusPct: establishmentBonusPct ?? transplantBonusPct ?? 0` into the establishment calculation; the zoned path (`crop-zone-commit.ts:848-855`) uses `seedQuality × (1 + transplantBonusPct/100)`. Both reach population and stand quality, which feed yield potential and harvest grade.
- **source-verified** the bonus is consumed and cleared at completion, so it cannot compound into a second crop.

## Gaps

- Whole-field and zoned paths read the same fields but with different formulas (min vs. multiplicative), so the same transplant can yield a slightly different population depending on whether the planting was zoned.
- There is no observation field reporting the establishment loss caused specifically by the chill.

## Fix

- Share one establishment formula between `crop-completion.ts#applyPlantCompletion` and `crop-zone-commit.ts#applyZoneDECommit`, and publish a `transplantEstablishmentFactor` in the field observation.

## Evidence

source-verified.
