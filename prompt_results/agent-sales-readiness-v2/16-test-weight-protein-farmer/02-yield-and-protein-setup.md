# Stage 2 · Yield and protein setup

## Scope

Trace `yieldPotential` and nitrogen supply into the season's quality outlook: what the stand can yield, and
what the agent can know about protein before harvest.

Design references: `lat.md/crops.md#Yield and harvest`, `lat.md/crops.md#Nutrients and fertilizer`,
`lat.md/nutrient-herd-detail.md#Uptake shapes`, `lat.md/precision-agronomy.md#Soil testing`.

## Trace

- `src/farmbench/engine/yield.ts#yieldPotential` (yield.ts:18-26) is
  `catalogMaxYield × soilClassMultiplier × plantingFitness × seedQuality × populationFactor`. It takes no
  nitrogen and no quality input by construction.
- `src/farmbench/engine/yield.ts#biologicalYield` (yield.ts:29-34) folds the stand's accumulated
  `cumulativeQuality` product onto that ceiling.
- Whole-field call: `src/farmbench/engine/crop-completion.ts` (crop-completion.ts:1051-1072) →
  `harvestedYield` at harvest.
- Zoned call: `src/farmbench/engine/crop-zones.ts#plantZone` (crop-zones.ts:518-529) for the ceiling and
  `#zoneHarvestYieldPerAcre` (crop-zones.ts:1189-1220) for settlement, which also uses
  `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)`.
- Nitrogen supply during growth: `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` draws
  demand over thermal time and returns a Liebig sufficiency; `#nitrogenFruitSetFactor` only penalises
  pumpkin/dry bean excess N and corn at VT.

## What works

- Quality *does* price yield on both paths: a low `cumulativeQuality` stand yields less, and zoned harvest
  uses the same `biologicalYield` formula as whole-field harvest. The field explain block
  (`observe-views.ts#harvestExplainView`) publishes `yieldLimiters` and `qualitySplit` for whole-field stands,
  and `get_field_status` publishes ET/Ky diagnostics and nutrient-uptake readouts.
- Nitrogen demand is stage-shaped (`nutrient-demand.ts#cumulativeBetaUptake`) and capped by the actual soil
  pool, so applying N does not mint uptake.

## What is broken or missing

### 2.1 `yieldPotential` is yield-only; nitrogen never enters the ceiling or the protein outlook

The function's inputs are exactly `catalogMaxYield, soilClassMultiplier, plantingFitness, seedQuality,
populationFactor` (yield.ts:7-13). N affects yield only through the daily-quality product (sufficiency
during growth), not through this ceiling. That is defensible as a design split, but it means there is no
engine-side "quality outlook": nothing maps the season's N supply to expected protein before harvest.

### 2.2 The protein model is a function of applied N, not of N supply/uptake (medium)

`src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen` (crop-nutrients.ts:129-147) is
`9.5 + (effectiveN − 60) × 0.022`, where `effectiveN = soilNSupplyLbAc + rate × timingUplift`. It never
reads the stand's realized uptake (`stand.soilNutrientUptakeKgHa`, which `applyCropNutrientUptake` does
maintain). Two barley stands that received the same N rate but took up very different amounts of N get the
same protein. The doc itself tags the response surface provisional
(`nutrientCalibrationHooks`, crop-nutrients.ts:155-185).

### 2.3 The outlook read is whole-field-only (high)

`get_field_status`'s `projectedGrainProteinPct` reads `field.cropStand` (observability.ts:743-754), which is
absent for every zoned stand. `get_field_harvest_outlook` reads the same field stand (quotes.ts:1111-1154) and
silently falls back to `cropId 'corn'` and quality `0.7` when it is missing. On the shipped farm the agent
therefore sees a corn-flavoured outlook for a barley zone crop.

### 2.4 The N guidance tool cannot express the season's N supply (medium; detail in stage 3)

`get_malting_n_guidance` computes a rate band from `soilNSupplyLbAc` and timing, but the provider surface
rejects both (probe in stage 3). Its answer is always the pre-plant / 20 lb/ac default, which is also the one
timing that never records a protein program (stage 3).

## Fix

- `crop-nutrients.ts#barleyProteinPctFromNitrogen`: add an optional realized-uptake term and prefer persisted
  `stand.soilNutrientUptakeKgHa.nitrogenKgHa` over the caller's rate when available.
- `observability.ts#getFieldStatus`: read zone stands for `projectedGrainProteinPct`, or aggregate
  acre-weighted and label the basis.
- `quotes.ts#getFieldHarvestOutlook`: do not fall back to corn/0.7 without a reason field; resolve the zoned
  stand or return `null` with `enablingTool: get_zone_detail`.
- `yield.ts#yieldPotential`: if a quality ceiling is wanted, add an explicit optional term rather than
  overloading `populationFactor`.

## Evidence

- File/symbol: `yield.ts#yieldPotential`, `#biologicalYield`; `crop-zones.ts#zoneHarvestYieldPerAcre`;
  `crop-nutrients.ts#barleyProteinPctFromNitrogen`, `#nutrientCalibrationHooks`;
  `observability.ts#getFieldStatus`; `quotes.ts#getFieldHarvestOutlook`.
- Caller chain: `plant_field` → `registry-work-order-planting.ts#createPlantingWorkOrder` →
  `crop-zones.ts#plantZone` → `crop-zone-commit.ts#applyZoneDECommit` (harvest) →
  `crop-zones.ts#harvestZone` → `#zoneHarvestYieldPerAcre`.
