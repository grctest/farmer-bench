# Stage 4 - Provisional haircut

Does the planting-window winter-survival/vernalization haircut reach yield potential and final
grade, or is it published but uncalled?

## Public surface

- `src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS` (winter wheat optimal
  DOY 244-263, late tiers from 264 at -0.5%/day and 276+ at -1.0%/day),
  `#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate`, `#finalPlantingCoverage`.
- Settlement: `src/farmbench/engine/crop-completion.ts` (`applyPlantCompletion`,
  `plantingFitness`), reaching yield potential through the stand's persisted fitness.
- Grade: `src/farmbench/engine/harvest.ts#harvestGrade`,
  `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`.

## What the design docs promise

`lat.md/crops.md#Planting timing and weather losses`: planting-window deadlines bound
insurance coverage, and stage-specific factors price weather damage to stand and grain; a crop
with a published final planting date planted late is `void_uninsured` and carries a 0.7
fitness factor; public planting tools derive coverage from published state and reject
caller-supplied overrides.

## Source trace

- `applyPlantCompletion` computes `plantingFitness = calibratedPlantingYieldFactor(crop,
  plantingJanDay) × (1 - 0.15 × herbicide carryover) × unharvestedCarryoverFactor`, then
  applies `lateInsuranceFactor` (0.7 when `finalPlantingCoverage` returns `void_uninsured`).
- `calibratedPlantingYieldFactor` sums the late tiers' per-day losses for the winter wheat
  window; it is date-only.
- `plantingFitness` persists on the stand and multiplies yield potential (the same factor
  forage uses via `forageStandYieldFraction`).
- The harvest grade is produced by `harvestGrade`/`harvestQualityOverlay` from stand and
  weather quality; the planting haircut does not enter the grade.

## What works

- The haircut is live, not advisory: it is applied at planting settlement and carried into yield potential.
- Late planting and post-final-date planting are priced twice as intended (late tiers plus the 0.7 void factor).
- The soil-temperature gate is enforced for planting.

## What is broken or missing for an AI agent

1. **The "winter-survival" haircut is not weather-driven (Medium).** It depends only on the
   planting date; the actual winter (warm or cold, chilling accrued or not) never changes it.
   A warm winter that fails vernalization does not worsen the haircut, and a harsh winter that
   kills the stand is only caught by the separate frost-kill gate. The name promises a
   survival model that does not exist.
2. **The haircut reaches yield, not grade (Low).** The prompt allows either, but an agent reading
   "final grade" in the docs will not find the planting factor in the grade path.
3. **The 365-day horizon makes the haircut unrecoverable (High, shared with stage 5).** The
   harvested yield it discounts can only be realized in a 730-day run, so in a one-year run the
   haircut only changes a crop that is never harvested.

## How to fix

- Make the winter-survival component weather-driven (winter minimum temperature and chill
  satisfaction) or rename it "late-planting haircut" so the docs do not promise survival.
- If the intended design is that it reaches grade, thread the persisted planting fitness into
  the harvest quality overlay; otherwise correct the docs.
