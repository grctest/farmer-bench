# Findings and fixes: Sunflowers (`sunflower`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localised schema/document/helper drift).
Every finding is source-verified; no finding depends on a runtime probe that was not run.

## F-SUN-01 - Oilseed harvest grade ceiling falls back to the grain default

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/crop-quality.ts#grainMoistureBandsForCrop filters handling_class === "grain"; sunflower is "oilseed" in catalog/data/grain-handling.json, so gradeCeilingPct defaults to 15.5 instead of the published 8-10% ideal. Severe 15% gate is applied later by src/farmbench/engine/elevator.ts#elevatorReceivingGateFor.

**Fix**: Include oilseed profiles in the harvest moisture band lookup and use the crop elevator_severe_moisture_pct for the harvest grade ceiling.

**Regression scenarios**: Positive: a 12% sunflower lot is graded wet. Negative: a dry 9% lot is not spuriously docked.

## F-SUN-02 - No Ky entry means no ET-deficit drought overlay for sunflower

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/yield.ts#WATER_STRESS_KY has no sunflower key and waterStressCropIdFor("sunflower") returns undefined; src/farmbench/engine/agronomy.ts#etWaterQualityFactor returns legacyWaterQuality unchanged for undefined crops.

**Fix**: Add an explicit sunflower Ky band (or an explicit neutral fallback constant) so the drought response is deliberate, not an absence.

**Regression scenarios**: Positive: a defined Ky entry changes an ET deficit as published. Negative: an oilseed price cannot be changed by caller-supplied drought labels.

## F-SUN-03 - US No. 1 grade unreachable at the 28-32 lb/bu oilseed band

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/harvest.ts#harvestGrade >=58 lb/bu; src/farmbench/engine/crop-quality.ts#grainTestWeightBand derives 26-34 with min 28 for sunflower.

**Fix**: Publish an oilseed grade ladder keyed to the 28-32 lb/bu band.

**Regression scenarios**: Positive: clean oilseed reaches its top grade. Negative: sub-28 lot is sample/light.

## F-SUN-04 - Pounds-denominated price not runtime-probed

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: Catalog sunflower base_price unit "lb" (25 cents/lb) and yield_ceiling 2,200 lb/ac are source-verified; settledLotPriceCents prices persisted lots per unit. No dispatcher probe confirmed pounds x cents settlement.

**Fix**: Run an authorised fixed-seed probe asserting cash == quantity_lb x graded cents/lb, not bushels.

**Regression scenarios**: Positive: 2,200 lb at grade par settles 55,000 cents/ac. Negative: a caller-supplied price argument is ignored.
