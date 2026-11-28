# Findings and fixes: Sunflowers (`sunflower`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localised schema/document/helper drift).
Every current finding is **source-verified** against the checked-out source; no finding depends on a runtime probe that was not run. Items previously reported but now fixed are listed at the end and are not counted as current findings.

## F-SUN-01 - Oilseed harvest grade ceiling falls back to the grain default

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: crop-quality.ts#grainMoistureBandsForCrop filters handling_class === 'grain'; sunflower is 'oilseed' in grain-handling.json, so gradeCeilingPct defaults to 15.5 instead of the published 8-10% ideal.

**Fix**: Include 'oilseed' in grainMoistureBandsForCrop's profile filter so the published ceiling governs the grade.

**Regression scenarios**:

- Positive: an in-band 9% oilseed lot reaches its top grade
- Negative: a damp 15% oilseed lot is high-moisture graded and docked

## F-SUN-02 - No sunflower Ky entry means no ET-deficit drought overlay

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: yield.ts#WATER_STRESS_KY has no sunflower key and waterStressCropIdFor('sunflower') returns undefined, so the ET water-quality path leaves the legacy value unchanged.

**Fix**: Add an explicit sunflower oilseed Ky band and map it in waterStressCropIdFor so seed-fill drought reaches yield.

**Regression scenarios**:

- Positive: a seed-fill ET deficit cuts sunflower yield
- Negative: an unmapped crop still falls back safely without a harsh default

## F-SUN-03 - US No.1 grade unreachable at the 28-32 lb/bu oilseed band

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: harvest.ts#harvestGrade hardcodes US No.1 at >=58 lb/bu; crop-quality.ts#grainTestWeightBand derives 26-34 with min 28 for sunflower.

**Fix**: Use the oilseed published band for the top grade rather than the corn 58 lb/bu threshold.

**Regression scenarios**:

- Positive: a high-quality sunflower lot at 32 lb/bu reaches its top published grade
- Negative: a light lot below 28 is docked

## F-SUN-04 - Pounds-denominated price not runtime-probed

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: Catalog base_price unit 'lb' (25¢/lb) and yield_ceiling 2,200 lb/ac are source-verified; settledLotPriceCents prices persisted lots per unit. No dispatcher probe confirmed pounds x cents settlement.

**Fix**: Run an authorised fixed-seed playthrough asserting a 2,200 lb/ac lot settles at pounds x 25 cents with the earned grade haircut.

**Regression scenarios**:

- Positive: clean lot cash equals 2,200 x acres x 25 cents less published charges
- Negative: a bushel conversion yields a different value and fails the unit test

## Now-fixed items (removed from the current finding count)

- Pollination is fs25_boosted with live callers (bees.ts#POLLINATION_EFFECT_SENSITIVITY / #canonicalPollinationFactor, crop-completion.ts#harvestCompletion).
- Shared Sclerotinia with dry_bean is explicit in ROTATION_PATHOGEN_HOST_GROUPS with a 2-year interval.
- 28-32 lb/bu oilseed profile and 2,200 lb/ac / 25¢/lb pound units are persisted and settled, not converted to bushels.
- `sunflower_oil` identity-preserved programme resolves to an approved SKU.
