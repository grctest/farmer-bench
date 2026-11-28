# Findings and fixes: Oats (`oats`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localised schema/document/helper drift).
Every current finding is **source-verified** against the checked-out source; no finding depends on a runtime probe that was not run. Items previously reported but now fixed are listed at the end and are not counted as current findings.

## F-OAT-01 - Straw byproduct recognises other_income at harvest with no buyer

**Severity**: High. **Evidence class**: source-verified.

**Evidence**: crop-completion.ts#harvestCompletion (strawLot ~2504-2531) books an inventory debit plus `other_income` credit at lot creation; crop-operations.ts#applyFieldOperationCompletion (bale_straw ~1795) repeats it.

**Fix**: Defer other_income until a straw lot is actually sold; keep only an inventory entry at creation and add a double-count guard in market-sale-paths.ts#settledLotPriceCents.

**Regression scenarios**:

- Positive: harvest a straw-yielding oat field and assert zero other_income until a straw sale settles
- Negative: call harvest/bale twice on the same order and assert no second income credit

## F-OAT-02 - Calibrated spring-grain soil gate is 3 C, not the 4.4 C catalog base

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.spring_grain.minSoilTempC=3 while PLANTING_SLOPES.oats.minSoilTempC=4 and oats.json#gdd.base_c=4.4; calibratedPlantingCropForCrop('oats')->spring_grain.

**Fix**: Set spring_grain.minSoilTempC to the published 4 C floor or add per-crop calibrated groups.

**Regression scenarios**:

- Positive: a 4.5 C seedbed passes for oats
- Negative: a 3.5 C seedbed is refused for oats

## F-OAT-03 - US No.1 grade unreachable for the 32 lb/bu oat band

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: harvest.ts#harvestGrade hardcodes US No.1 at >=58 lb/bu; crop-quality.ts#grainTestWeightBand derives 30-32 for oats. A top-quality oat lot still grades US No.2.

**Fix**: Give low-test-weight small grains a published grade ladder or normalise test weight to the crop band in grainTestWeightBand/harvestGrade.

**Regression scenarios**:

- Positive: a high-quality oat lot at 32 lb/bu reaches its top published grade
- Negative: a genuinely light oat lot below the crop floor is still docked

## F-OAT-04 - Advertised stress helpers are advisory without production callers

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: yield.ts#waterStressFactor and timing-curves.ts#lodgingLossFactor have no live production caller; live paths are etDeficitYieldFactor and yield.ts#lodgingStressFactor.

**Fix**: Wire the named helpers into the live path or mark them deprecated in the public schema/docs.

**Regression scenarios**:

- Positive: response identical whether the helper is called or not
- Negative: removing the helper does not change settlement

## Now-fixed items (removed from the current finding count)

- The 2.5 bu/ac seed rate is converted at 32 lb/bu rather than a per-seed default (catalog/seed-populations.ts#SEED_BUSHEL_CROP.oats + core/units.ts#BUSHEL_WEIGHT_POUNDS).
- Oat grain-handling profile (32 lb/bu, 12.5-13% ideal, 12-13% safe) is present instead of a generic 56/60 lb/bu default.
- small_grain water-stress Ky is explicit and consumed (yield.ts#WATER_STRESS_KY.small_grain boot_anthesis 1.3).
- `food_grade_oats` resolves to an approved SKU in specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS.
