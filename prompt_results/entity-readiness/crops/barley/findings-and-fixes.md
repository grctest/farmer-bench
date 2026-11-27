# Findings and fixes: Barley (spring type) (`barley`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localised schema/document/helper drift).
Every finding is source-verified; no finding depends on a runtime probe that was not run.

## F-BAR-01 - Prompt cites barleyProteinPctFromNitrogen in crop-quality.ts; the live symbol is in crop-nutrients.ts

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen = 9.5 + (effectiveN - 60)*0.022 clamped 7-16; consumed by crop-completion.ts and crop-nutrients.ts. crop-quality.ts#maltingBarleyQuality owns the 9-12.5% acceptance. The prompt citation is stale.

**Fix**: Correct the citation and add a @lat link from crop-nutrients to the malting spec section.

**Regression scenarios**: Positive: N=60 yields 9.5% protein. Negative: N=120 yields >12.5% and grades feed.

## F-BAR-02 - Calibrated spring-grain gate is 3 C, not the published 4 C

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.spring_grain.minSoilTempC=3 and calibratedPlantingCropForCrop("barley") returns spring_grain; PLANTING_SLOPES.barley.minSoilTempC=4.

**Fix**: Use 4 C for the calibrated spring-grain group or split barley into its own calibrated window.

**Regression scenarios**: Positive: a 4 C seedbed passes. Negative: a 3 C seedbed is refused.

## F-BAR-03 - Malting band source/plan discrepancy not reconciled from plans (out of scope)

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/crop-quality.ts#MALTING_PROTEIN_BAND_PCT = {min:9,max:12.5}, maltingBarleyQuality also enforces moisture<=13.5%, germination>=95%, quality>=0.75 and DON reject at >=50. The prompt cites a plan saying 11.5-13.5%; plans/ were excluded by the prompt, so the discrepancy is recorded as historical, not resolved.

**Fix**: Reconcile the plan text to the source constant; do not average the bands.

**Regression scenarios**: Positive: 11% protein with spec met grades malting. Negative: 13% protein grades feed.

## F-BAR-04 - Straw byproduct posts other_income at harvest

**Severity**: High. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/crop-completion.ts#harvestCompletion strawLot (2504-2531) books other_income on creation for barley (straw_yielding flag); bale_straw in crop-operations.ts repeats the pattern.

**Fix**: Book inventory only at creation and recognise income at an actual straw sale.

**Regression scenarios**: Positive: no revenue until a buyer settles. Negative: duplicate harvest/bale cannot double-count.
