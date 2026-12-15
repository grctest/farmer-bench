# Prompt update log - PU47

- prompts/sales-prompts/62-flower-specialty-contract-farmer.md | changed | florist_recurring programme now exists in SPECIALTY_PROGRAMME_TERMS; updated seam/bullet and generalized deliverable line
- prompts/sales-prompts/63-flower-grade-premium-farmer.md | changed | florist_a/b/c/cull haircuts now in GRADE_DISCOUNTS; renamed florist_cull to cull, rewrote seam, fixed "flower ladder is not wired"
- prompts/sales-prompts/64-flower-holiday-demand-farmer.md | changed | cut_flowers/sunflower_flowers profiles now in DEFAULT_PRICE_PROFILES/BASE_PRICES_CENTS; updated seam, bullet and stage-3 wording
- prompts/sales-prompts/65-oilseed-sunflower-buyer-farmer.md | changed | oil_crush channel and sunflower_flowers product/channels now exist; sunflower profile is lb-denominated; handling_class moved to grain-handling.json
- prompts/sales-prompts/66-agritourism-season-revenue-farmer.md | verified | all cited symbols (AGRITOURISM_OFFERINGS, hostAgritourism, non-crop policy encode/decode, ownerHourConflict, diversificationToolEntries) and the 20-head policy threshold still match source
- prompts/sales-prompts/67-hunting-lease-easement-farmer.md | verified | LAND_ENTERPRISES/enroll/terminate/croppingAcres/landEnterpriseAlerts and landEnterpriseToolEntries exist; day-90/day-120 duties and 0.2 clawback confirmed
- prompts/sales-prompts/68-noncrop-insurance-claim-farmer.md | verified | non-crop policy symbols exist; COINSURANCE_REQUIRED_PCT 0.8 and CLAIM_NOTICE_DAYS 30 confirmed; eventMagnitude exists
- prompts/sales-prompts/69-prevented-planting-indemnity-farmer.md | verified | aphYieldFromHistory, insuranceSubsidyCents, preventedPlantingClaimKey, settleDuePreventedPlanting, insurancePremium and insuranceToolEntries all exist
- prompts/sales-prompts/70-revenue-protection-guarantee-farmer.md | verified | RMA_CROP_PROFILES and rma* helpers, indemnityCents, aphYieldFromHistory, finance/insurance-night.ts and insuranceToolEntries all exist
- prompts/sales-prompts/71-warehouse-receipt-collateral-farmer.md | verified | eligibleCollateralFromState, collateralAdvanceCents, COLLATERAL_PLEDGE_PREFIX, lienSaleGuard, markets-tool-sell-spot.ts and computeNav exist; LIEN_LOCK_MODE is still memo_only
- prompts/sales-prompts/72-deferred-payment-fee-farmer.md | verified | deferredPayStorageFeeCents and BUYER_DEFAULT_HAIRCUT_PCT exist; cited files exist and the helper still has no live caller, so the seam hypothesis stands
- prompts/scenario-prompts/01-chicken-farmer.md | changed | all cited symbols exist; updated current-implementation block to drop colliding CHK ids and list the open High caveats (no fixed-seed margin, net-negative molt, registration dominated by baseline)
