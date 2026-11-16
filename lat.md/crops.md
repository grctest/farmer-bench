# Crops and soil

Crop outcomes emerge from soil physics, development under climate, stress-limited yield, and harvest settlement.

Each field carries soil and an optional crop stand; agronomy advances both per tick. The result is graded, dried, and moved into inventory. See [[events-markets#Markets and prices]] for sale paths and [[spatial-realism#Field zones]] for zone-level crops.

## Soil

One soil model tracks water, temperature, nutrients, pH, and compaction per field.

[[src/farmbench/engine/soil.ts#createSoil]] seeds texture-based properties, and [[src/farmbench/engine/soil.ts#updateSoilWithFlux]] applies water and nutrient movement. [[src/farmbench/engine/soil.ts#waterStress]], [[src/farmbench/engine/soil.ts#nutrientSufficiency]], and [[src/farmbench/engine/soil.ts#phQualityFactor]] convert soil state into growth limits, while [[src/farmbench/engine/soil.ts#isTrafficable]] gates fieldwork.

## Crop development

Growth is GDD-driven, climate-shaped, and stage-gated.

[[src/farmbench/engine/phenology.ts#createCropStand]] opens a stand and [[src/farmbench/engine/phenology.ts#gddForDay]] plus [[src/farmbench/engine/phenology.ts#stageForGdd]] advance it. [[src/farmbench/engine/agronomy.ts#createAgronomySystem]] runs the per-tick field pass, using [[src/farmbench/engine/agronomy.ts#dayLengthHours]], [[src/farmbench/engine/agronomy.ts#quarterlyCropGdd]], and winter-crop vernalization helpers. [[src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion]] settles plant, spray, fertilize, and harvest work orders into state.

## Yield and harvest

Yield is potential reduced by water, nitrogen, heat, frost, lodging, and pests.

[[src/farmbench/engine/yield.ts#yieldPotential]] and [[src/farmbench/engine/yield.ts#harvestedYield]] apply the stress factors, and [[src/farmbench/engine/agronomy.ts#pestPressureComponents]] feeds pest pressure. Harvest grade and moisture come from [[src/farmbench/engine/harvest.ts#harvestGrade]] and [[src/farmbench/engine/harvest.ts#drydownMoisture]], with [[src/farmbench/engine/harvest.ts#moistureDiscountCents]] pricing wet grain and [[src/farmbench/engine/harvest.ts#harvestToInventory]] creating lots.

## Nutrients and fertilizer

Fertilizer rates convert to nutrient applications, and rotation credits return nitrogen.

[[src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication]] converts product rates into N/P/K, with [[src/farmbench/engine/fertilizer.ts#isFertilizerProductId]] validating products. [[src/farmbench/engine/soil.ts#applyNutrients]] and [[src/farmbench/engine/soil.ts#applyLime]] mutate soil, while [[src/farmbench/engine/crop-zones.ts#legumeNCreditForCrop]] credits legume rotations.
