# Findings and fixes: Canola/rapeseed (spring type) (`canola`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localised schema/document/helper drift).
Every current finding is **source-verified** against the checked-out source; no finding depends on a runtime probe that was not run. Items previously reported but now fixed are listed at the end and are not counted as current findings.

## F-CAN-01 - Legacy optimal planting day is about a month before the catalog optimum

**Severity**: High. **Evidence class**: source-verified.

**Evidence**: timing-curves.ts#PLANTING_SLOPES.canola.optimalDay=67 (Jan DOY ~Mar 8) while its own comment claims 'DOY 67 (Apr 8)' and canola.json optimal window is Apr 1-15 (DOY 91-105); canola has no calibrated group, so plantingDateYieldFactor applies ~7.2% loss inside the published optimum.

**Fix**: Set PLANTING_SLOPES.canola.optimalDay to the Apr 1-15 midpoint (DOY 98) and correct the comment.

**Regression scenarios**:

- Positive: an Apr 8 planting receives no timing penalty
- Negative: a Mar 8 planting is penalised as early

## F-CAN-02 - Legume-credit exclusion correct but Ky drought response absent

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: crop-quality.ts#LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS contains only canola and is consumed by refinedRotationQualityFactor; nutrient gating also excludes canola. WATER_STRESS_KY has no canola entry and waterStressCropIdFor returns undefined, so no Ky overlay applies.

**Fix**: Add an explicit canola oilseed Ky band and map it in waterStressCropIdFor.

**Regression scenarios**:

- Positive: a flowering ET deficit cuts canola yield
- Negative: the legume-credit exclusion still holds after a soybean predecessor

## F-CAN-03 - Oilseed harvest moisture ceiling uses grain default 15.5%

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: crop-quality.ts#grainMoistureBandsForCrop filters handling_class === 'grain'; canola is 'oilseed' (50 lb/bu, ideal 8-9%, severe 13%) in grain-handling.json.

**Fix**: Include 'oilseed' in grainMoistureBandsForCrop's profile filter.

**Regression scenarios**:

- Positive: an in-band 9% oilseed lot reaches its top grade
- Negative: a damp 13% oilseed lot is high-moisture graded and docked

## F-CAN-04 - Pollination and pounds/bushel settlement not runtime-probed

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: bees.ts#POLLINATION_EFFECT_SENSITIVITY.fs25_boosted=0.5 with a live canonicalPollinationFactor caller in crop-completion.ts; observation publishes pollination status. No fixed-seed probe measured paid-hive ROI or 1,050¢/bu realisation.

**Fix**: Run an authorised fixed-seed playthrough with and without a hired hive and assert the yield/cash delta.

**Regression scenarios**:

- Positive: a paid hive raises realised yield and cash beyond its cost
- Negative: no hive leaves measurable money on the table

## Now-fixed items (removed from the current finding count)

- The negative legume-credit claim is now explicitly enforced (crop-quality.ts#LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS and crop-nutrients.ts gating), not a broad oilseed match.
- 0.65 stand fraction and 50 lb/bu oilseed profile are live (crops/canola.json, grain-handling.json).
- fs25_boosted pollination has live callers (bees.ts#canonicalPollinationFactor, crop-completion.ts#harvestCompletion).
- `canola_oil` identity-preserved programme resolves to an approved SKU with its own quality gates.
