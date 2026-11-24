# Nutrient management and herd detail

Uptake shapes, nitrogen guidance, application timing, cohort limits, body condition, and feed reserves refine biological realism.

These modules turn coarse crop and herd models into stage-aware, weather-aware behavior. See [[crops#Nutrients and fertilizer]] and [[livestock-systems#Nutrition and growth]].

## Uptake shapes

Crop nutrient uptake follows stage-shaped curves rather than flat rates.

[[src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes]] returns beta-shaped uptake curves per crop and nutrient. [[src/farmbench/engine/nutrient-demand.ts#CropUptakeBaseline]] anchors total seasonal demand, feeding [[src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake]].

## Recommendations

Nitrogen guidance encodes agronomic rules for corn and soybeans.

[[src/farmbench/engine/nutrient-recommendations.ts#cornMRTNNitrogenBand]] returns a calibrated MRTN band for corn (135-160 lb N/ac after soybean at MRTN 148, 185-218 after corn at MRTN 202) from CROP 3073 / Regional CNRC, Iowa State Edition 2024/2025 at the 0.10 price ratio, and [[src/farmbench/engine/nutrient-recommendations.ts#soybeanNitrogenGuidance]] advises on soybeans. The 30-50 lb soybean credit in [[src/farmbench/engine/nutrient-recommendations.ts#SOYBEAN_NITROGEN_CREDIT_BAND]] is already embedded in the corn-after-soybean MRTN, so [[src/farmbench/engine/nutrient-recommendations.ts#cornNitrogenRecommendation]] reports it but never subtracts it twice. [[src/farmbench/engine/nutrient-recommendations.ts#ALFALFA_NITROGEN_CREDIT_BANDS]] holds good/fair/second-year alfalfa credits, and [[src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc]] grosses up N for late-terminated cereal rye.

## Timing and retention

Application timing, fall anhydrous limits, and nitrate decay change nutrient value.

[[src/farmbench/engine/nutrient-timing.ts#fallAnhydrousAllowed]] blocks warm-soil fall application. [[src/farmbench/engine/nutrient-timing.ts#wetSpringRetention]] and [[src/farmbench/engine/nutrient-timing.ts#nitrateCreditDecay]] adjust retained nitrogen over time.

## Cohort and animal limits

Cohort and individual detail have explicit caps and paging to bound payloads.

[[src/farmbench/engine/livestock-cohorts.ts#FULL_INDIVIDUAL_TABLE_CAP]] and [[src/farmbench/engine/livestock-cohorts.ts#SENTINEL_SAMPLE_CAP]] bound detail expansion. [[src/farmbench/engine/livestock-cohorts.ts#ANIMAL_PAGE_LIMIT]] bounds observation paging, and the live movement-history cap is [[src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP]] used by [[src/farmbench/engine/livestock-movements.ts#appendHerdMovement]]; the same-valued `MOVEMENT_RECORD_CAP` in [[src/farmbench/engine/livestock-cohorts.ts]] is a legacy constant with no callers.

## Body condition and hazards

Body condition scoring and feed-hazard triggers model subtle health drift.

[[src/farmbench/engine/livestock-depth.ts#bodyConditionScore]] scores condition and [[src/farmbench/engine/livestock-depth.ts#bcsTrend]] reports direction. [[src/farmbench/engine/livestock-depth.ts#feedHazardTrigger]] flags dangerous feed, feeding [[livestock-systems#Disease and health]].

## Reserves and mortality

Feed and water reserves, quality, and daily mortality determine survival under shortage.

[[src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays]] projects days of cover and [[src/farmbench/engine/livestock-reserves.ts#conditionDrift]] ties reserves to condition. [[src/farmbench/engine/livestock-reserves.ts#dailyMortality]] applies shortage mortality, and [[src/farmbench/engine/livestock-reserves.ts#NOMINAL_FEED_VALUE_CENTS_PER_KG]] values stored feed.
