# Findings and fixes: Dry beans (`dry-bean`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localised schema/document/helper drift).
Every finding is source-verified; no finding depends on a runtime probe that was not run.

## F-BEAN-01 - Advertised 35 C drying-air ceiling has no live enforcement

**Severity**: High. **Evidence class**: source-verified.

**Evidence**: catalog/data/grain-handling.json dry_bean handling_notes says "Keep drying air below 35 C", but src/farmbench/engine/drying.ts#estimateDrying takes only (quantityBu, moisturePct, targetMoisturePct, rateCentsPerBu) and planDryerBatch has no air-temperature argument; heat_damaged grade exists in grade-discounts.ts with no crop-specific 35 C trigger.

**Fix**: Add a crop-air-temperature input to planDryerBatch/dry_batch and stamp heat_damaged only above 35 C for dry_bean.

**Regression scenarios**: Positive: drying at 34 C leaves grade intact. Negative: drying at 36 C stamps heat_damaged and lowers settlement.

## F-BEAN-02 - Sclerotinia memory is live but the Ky stage key does not match the catalog peak

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS maps sunflower and dry_bean to "sclerotinia" and ROTATION_INTERVAL_YEARS.dry_bean=3 - source-verified. src/farmbench/engine/yield.ts#WATER_STRESS_KY.dry_bean uses "pod_fill" while catalog/data/crops/dry_bean.json water_sensitivity_peak = "pod set".

**Fix**: Align the stage key with the catalog peak or add an explicit alias in waterStressStageFor.

**Regression scenarios**: Positive: pod-set drought applies the 1.15 Ky. Negative: vegetative drought uses the 0.9 overall.

## F-BEAN-03 - No specialty programme entry despite contracted food-grade claim

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS has no dry_bean programme, while CONTRACT_GATED_CROPS includes dry_bean and the crop is in catalog/crops.ts#SPECIALTY_CROP_IDS.

**Fix**: Add an identity-preserved dry-bean programme or document that only the 0.8 spot/feed fallback applies.

**Regression scenarios**: Positive: an in-spec contracted lot earns a published band. Negative: a caller programme label cannot mint a premium.

## F-BEAN-04 - Storage-sensitive branch and 22% gate not runtime-probed

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: isStorageSensitiveCrop is consumed by crop-quality.ts#advanceStoredCropQuality; 22% severe gate is in catalog/data/grain-handling.json and read by elevator.ts. No dispatcher probe was run.

**Fix**: Probe a 23% harvest-moisture lot and a 15% lot and assert rejection vs settlement.

**Regression scenarios**: Positive: 15% lot settles. Negative: 23% lot is refused without cash.
