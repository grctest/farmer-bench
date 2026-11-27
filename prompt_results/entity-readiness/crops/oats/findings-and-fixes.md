# Findings and fixes: Oats (`oats`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localised schema/document/helper drift).
Every finding is source-verified; no finding depends on a runtime probe that was not run.

## F-OAT-01 - Straw byproduct recognises other_income at harvest with no buyer

**Severity**: High. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/crop-completion.ts#harvestCompletion (strawLot at 2504-2531 posts inventory debit / other_income credit) and src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion (bale_straw at 1743-1781 repeats the same income credit).

**Fix**: Defer other_income to the point a straw-bedding lot is actually sold; keep only an inventory debit at creation and add a sale-path check that the lot cannot be double-counted.

**Regression scenarios**: Positive: harvest a straw-yielding oat field, verify inventory + straw lot and zero other_income until a sale settles. Negative: call harvest twice / bale twice on same order and confirm no second income credit.

## F-OAT-02 - Calibrated spring-grain soil gate is 3 C, not the catalog 4.4 C base or legacy 4 C

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.spring_grain.minSoilTempC = 3 vs src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.oats.minSoilTempC = 4 and catalog/data/crops/oats.json gdd.base_c = 4.4.

**Fix**: Set spring_grain.minSoilTempC to the published oats/barley base (4 C) or add per-crop calibrated groups so the cool-season advantage is not broader than published.

**Regression scenarios**: Positive: a 4.5 C seedbed passes. Negative: a 3.5 C seedbed is refused for oats.

## F-OAT-03 - US No. 1 grade unreachable for a 32 lb/bu grain

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/harvest.ts#harvestGrade hardcodes US No. 1 at >=58 lb/bu; src/farmbench/engine/crop-quality.ts#grainTestWeightBand derives 30-36 lb/bu for oats (min 30) and crop-zones.ts#setZoneHarvestCompletion hardcodes a 54 lb/bu floor.

**Fix**: Give low-test-weight small grains a published grade ladder (or normalise test weight to the crop band before applying 58/54 thresholds) and pass the crop minTestWeight in the zone path.

**Regression scenarios**: Positive: a high-quality oat lot at 32 lb/bu reaches its top published grade. Negative: a genuinely light oat lot below the crop floor is still docked.

## F-OAT-04 - Advertised stress helpers are advisory without production callers

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/yield.ts#waterStressFactor and src/farmbench/engine/timing-curves.ts#lodgingLossFactor have no production caller; lat.md/crops.md explicitly marks them advisory; live paths are etDeficitYieldFactor and yield.ts#lodgingStressFactor.

**Fix**: Either wire the named helpers into the live path or mark them deprecated in the public schema and docs so an agent does not rely on them.

**Regression scenarios**: Positive: response identical whether helper is called or not. Negative: removing the helper does not change settlement (documents the advisory status).
