# Nutrient management and herd detail

Uptake shapes, nitrogen guidance, application timing, cohort limits, body condition, and feed reserves refine biological realism.

These modules turn coarse crop and herd models into stage-aware, weather-aware behavior. See [[crops#Nutrients and fertilizer]] and [[livestock-systems#Nutrition and growth]].

## Uptake shapes

Crop nutrient uptake follows stage-shaped curves rather than flat rates.

[[src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes]] returns beta-shaped uptake curves per crop and nutrient. [[src/farmbench/engine/nutrient-demand.ts#CropUptakeBaseline]] anchors total seasonal demand, feeding [[src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake]].

## Recommendations

Nitrogen guidance encodes agronomic rules for corn and soybeans.

[[src/farmbench/engine/nutrient-recommendations.ts#cornMRTNNitrogenBand]] returns an MRTN band for corn, and [[src/farmbench/engine/nutrient-recommendations.ts#soybeanNitrogenGuidance]] advises on soybeans. [[src/farmbench/engine/nutrient-recommendations.ts#SOYBEAN_NITROGEN_CREDIT_LB_AC]] sets the legume credit.

## Timing and retention

Application timing, fall anhydrous limits, and nitrate decay change nutrient value.

[[src/farmbench/engine/nutrient-timing.ts#fallAnhydrousAllowed]] blocks warm-soil fall application. [[src/farmbench/engine/nutrient-timing.ts#wetSpringRetention]] and [[src/farmbench/engine/nutrient-timing.ts#nitrateCreditDecay]] adjust retained nitrogen over time.

## Cohort and animal limits

Cohort and individual detail have explicit caps and paging to bound payloads.

[[src/farmbench/engine/livestock-cohorts.ts#FULL_INDIVIDUAL_TABLE_CAP]] and [[src/farmbench/engine/livestock-cohorts.ts#SENTINEL_SAMPLE_CAP]] bound detail expansion. [[src/farmbench/engine/livestock-cohorts.ts#ANIMAL_PAGE_LIMIT]] and [[src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP]] bound observation and movement history.

## Body condition and hazards

Body condition scoring and feed-hazard triggers model subtle health drift.

[[src/farmbench/engine/livestock-depth.ts#bodyConditionScore]] scores condition and [[src/farmbench/engine/livestock-depth.ts#bcsTrend]] reports direction. [[src/farmbench/engine/livestock-depth.ts#feedHazardTrigger]] flags dangerous feed, feeding [[livestock-systems#Disease and health]].

## Reserves and mortality

Feed and water reserves, quality, and daily mortality determine survival under shortage.

[[src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays]] projects days of cover and [[src/farmbench/engine/livestock-reserves.ts#conditionDrift]] ties reserves to condition. [[src/farmbench/engine/livestock-reserves.ts#dailyMortality]] applies shortage mortality, and [[src/farmbench/engine/livestock-reserves.ts#NOMINAL_FEED_VALUE_CENTS_PER_KG]] values stored feed.
