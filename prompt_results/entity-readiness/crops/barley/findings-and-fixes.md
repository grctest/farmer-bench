# Findings and fixes: Barley (spring type) (`barley`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localised schema/document/helper drift).
Every current finding is **source-verified** against the checked-out source; no finding depends on a runtime probe that was not run. Items previously reported but now fixed are listed at the end and are not counted as current findings.

## F-BAR-01 - Prompt cites barleyProteinPctFromNitrogen in crop-quality.ts; the live symbol is in crop-nutrients.ts

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: crop-nutrients.ts#barleyProteinPctFromNitrogen = 9.5 + (effectiveN-60)*0.022 clamped 7-16, consumed by crop-completion.ts; crop-quality.ts#maltingBarleyQuality owns the 9-12.5% acceptance.

**Fix**: Update the prompt/design citation to crop-nutrients.ts; no code fix needed.

**Regression scenarios**:

- Positive: a metered 80 lb N program lands protein in band
- Negative: a heavy early dose pushes protein above 12.5% and loses malting

## F-BAR-02 - Calibrated spring-grain gate is 3 C, not the published 4 C

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.spring_grain.minSoilTempC=3 and calibratedPlantingCropForCrop('barley')->spring_grain, while PLANTING_SLOPES.barley.minSoilTempC=4 and barley.json#gdd.base_c=4.

**Fix**: Set spring_grain.minSoilTempC to 4 or add per-crop calibrated groups.

**Regression scenarios**:

- Positive: a 4.5 C seedbed passes for barley
- Negative: a 3.5 C seedbed is refused

## F-BAR-03 - Malting band source/plan discrepancy not reconciled from plans (out of scope)

**Severity**: Low. **Evidence class**: source-verified (historical).

**Evidence**: crop-quality.ts#MALTING_PROTEIN_BAND_PCT={min:9,max:12.5}; maltingBarleyQuality also enforces moisture<=13.5%, germination>=95%, quality>=0.75 and DON reject at >=50. The prompt cites a plan saying 11.5-13.5%; plans/ were excluded.

**Fix**: Reconcile the plan text to the source 9-12.5% band; no source change intended.

**Regression scenarios**:

- Positive: 12.5% protein grades malting
- Negative: 13% protein grades feed

## F-BAR-04 - Straw byproduct posts other_income at harvest

**Severity**: High. **Evidence class**: source-verified.

**Evidence**: crop-completion.ts#harvestCompletion strawLot (~2504-2531) books other_income on creation for barley (straw_yielding); crop-operations.ts#applyFieldOperationCompletion (bale_straw ~1795) repeats it.

**Fix**: Defer other_income to sale; keep only an inventory entry at creation and add a double-count guard at settledLotPriceCents.

**Regression scenarios**:

- Positive: harvest a straw-yielding barley field and assert zero other_income until a straw sale settles
- Negative: double harvest/bale produces no second income credit

## Now-fixed items (removed from the current finding count)

- Nitrogen-driven protein is wired: barleyProteinPctFromNitrogen lives in crop-nutrients.ts and maltingBarleyQuality grades malting vs feed in crop-completion.ts.
- The 48 lb/bu profile, malting_barley programme, stubble/straw/mulch flags and protein projection in observation are all live.
- Fusarium/DON rejection blocks the malting price (crop-completion.ts#harvestCompletion).
