# Crop operations

Interventions, nutrient uptake, hauling, quality grading, valuation, drying, and moisture settlement turn a standing crop into saleable lots.

These are the execution details behind [[crops#Crop development]] and [[crops#Yield and harvest]]. Every step posts to the ledger and updates inventory.

## Interventions

Seedbed, downforce, prescriptions, tile repair, spray efficacy, drift, and REI entry shape outcomes.

[[src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor]] and [[src/farmbench/engine/crop-interventions.ts#downForceEstablishmentFactor]] affect establishment. [[src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy]] and [[src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints]] grade spraying, while [[src/farmbench/engine/crop-interventions.ts#reiEntryOutcome]] handles re-entry.

## Nutrient uptake and settlement

Crop uptake, protein response, and harvest export settle nutrients back into soil.

[[src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake]] draws nutrients during growth and [[src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest]] removes them at harvest. [[src/farmbench/engine/crop-nutrients.ts#nitrogenFruitSetFactor]] and [[src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen]] link nitrogen to quality.

## Hauling and storage

Hauling to elevators or bins has freight, fees, and spoilage consequences.

[[src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder]] applies haul orders, while [[src/farmbench/engine/storage-logistics.ts]] covers bin preparation and spoilage. [[src/farmbench/engine/drying.ts#estimateDrying]] and [[src/farmbench/engine/drying.ts#safeStorageMoisture]] keep stored grain safe.

## Quality grading

Crop-specific quality models grade potatoes, sugar beets, alfalfa, and grain.

[[src/farmbench/engine/crop-quality.ts#potatoBlightQuality]] and [[src/farmbench/engine/crop-quality.ts#potatoCureOutcome]] price potato outcomes. [[src/farmbench/engine/crop-quality.ts#sugarBeetQuality]] and [[src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor]] cover other crops.

## Valuation and moisture

Standing-crop value and harvest moisture determine NAV and dockage.

[[src/farmbench/engine/crop-valuation.ts#growingCropValueCents]] values growing crops and [[src/farmbench/engine/crop-valuation.ts#perennialStandValueCents]] values stands. [[src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct]] and [[src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct]] couple moisture to loss.

## Operation handlers

The work-order completion handlers in [[src/farmbench/engine/crop-operations.ts]] translate accepted operations into crop state changes, keeping the tool layer thin.

