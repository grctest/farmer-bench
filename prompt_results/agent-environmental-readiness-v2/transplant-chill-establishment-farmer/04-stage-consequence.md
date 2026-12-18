# Stage 4 — Stage consequence

**Question.** Does a chill-reduced population change stand quality and eventual grade through the
planting settlement path?

**Intended behavior (docs).** `lat.md/crops.md#Yield and harvest` says yield potential is reduced by
water, nitrogen, heat, frost, lodging and pests and that harvest settlement derives biological yield
from `yieldPotentialPerAcre × cumulativeQuality`. `lat.md/crops.md#Planting timing and weather losses`
says cold seedbeds reduce predicted germination. `lat.md/crops.md#Greenhouse climate and IPM` says
whole-field settlement applies reduced health to stand population and zoned settlement carries the
same effects in work-order data.

## What works (source-verified)

- **Whole-field path: cold → population → yield potential.** In
  `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`:
  - line 942–945 reads `transplantHealthFactor = (field.transplantHealthPct ?? 100) / 100`;
  - line 950–954 multiplies it into `planterPopulationFactor`;
  - line 1015–1019 passes `field.establishmentBonusPct ?? field.transplantBonusPct` as the prior
    establishment bonus into `src/farmbench/engine/yield.ts#establishmentBonusPct`;
  - line 1051–1072 feeds `populationFactor` and `(1 + establishmentBonus)` into
    `src/farmbench/engine/yield.ts#yieldPotential`;
  - line 1133 persists `populationFactor: planterPopulationFactor` on the stand;
  - line 1226–1248 consumes the one-shot field markers.
- **Zoned path carries the same population effect.**
  `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (lines 837–849) reads
  `transplantHealthFactor` from `effectData` (stamped by `plant_transplants`) and multiplies it into
  `populationFactor`, which reaches `plantZone`/`replantZone` (lines 900/952).
- **Yield potential is multiplicative and direct.**
  `src/farmbench/engine/yield.ts#yieldPotential` (lines 18–26) is
  `catalogMaxYield × soilClassMultiplier × plantingFitness × seedQuality × populationFactor`. A 10%
  cold population haircut is a 10% yield haircut before daily stress.
- **Stand value and NAV follow.** `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`
  (lines 42–67) prices `yieldPotentialPerAcre × cumulativeQuality × progress × acres × netPrice`;
  `src/farmbench/engine/scoring.ts#computeNav` folds that into `growingCrops` via `assembleNav`
  (lines 886–971) and `#computeDetailedNav` (lines 1464–1501), with the published 0.85 forced
  haircut. Harvest yield is the same potential folded by daily quality.
- **`computeNav` itself is not a transplant writer.** The prompt's
  `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` is the till/residue/chemistry
  completion handler; transplant population is applied at *planting* completion
  (`crop-completion.ts#applyPlantCompletion` / `crop-zone-commit.ts#applyZoneDECommit`) and valued by
  `crop-valuation.ts`, not in `applyFieldOperationCompletion`. No duplicate population path exists.

## What is broken or missing for an AI agent

- **Zoned bonus is 100× short (F1).** `crop-zone-commit.ts:857` applies the fractional marker as a
  percentage, so the establishment *bonus* leg is effectively absent on default zoned fields; only
  the population leg survives. Whole-field and zoned settlements therefore price the same hand-off
  differently.
- **Grade and stand quality do not move with chill (F8).** Cold changes `populationFactor` and
  `yieldPotentialPerAcre`, but not the stand's `cumulativeQuality`, `seedQuality` or the harvest
  grade path (`src/farmbench/engine/harvest.ts#harvestGrade`,
  `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`, which read moisture/test weight/damage
  history). A thin, chilled stand still grades the same as a full, warm one; the stage-4 expectation
  of "quality and eventual grade" is only half met.
- **Field-status readout can misattribute the credit.**
  `src/farmbench/engine/observe-views.ts#populationBonusSplitReadout` (lines 778–795) shows
  `field.establishmentBonusPct ?? field.transplantBonusPct` as "a separate persisted credit" with an
  enabling tool of `raise_transplants`; after zoned planting the field markers are cleared and the
  credit lives only in the stand's yield potential, so the agent cannot reconcile the readout with
  the zoned settlement.

## How to fix

- Fix the zoned unit mismatch first (Stage 3 / F1); then add a whole-field↔zoned parity check that a
  given batch health and night factor produce the same `yieldPotentialPerAcre` per acre.
- If grade should respond to a thinned stand, add a bounded thin-stand quality leg in
  `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` that persists on `CropStand` and is
  read by `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`; otherwise disclose on the
  field card that chill is population-only and leaves grade unchanged.
- Update `#populationBonusSplitReadout` to read the stand's folded establishment contribution when
  field markers have been consumed.
