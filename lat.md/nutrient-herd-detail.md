# Nutrient management and herd detail

Uptake shapes, nitrogen guidance, application timing, cohort limits, body condition, and feed reserves refine biological realism.

These modules turn coarse crop and herd models into stage-aware, weather-aware behavior. See [[crops#Nutrients and fertilizer]] and [[livestock-systems#Nutrition and growth]].

The crop half distributes seasonal demand across thermal time and enforces no-double-count rules on legume credits; the herd half replaces flat head counts with bounded individual detail and derived reserve quality. Most magnitudes are tagged provisional in their return values, so an agent must read `evidenceStatus` rather than treat every published band as calibrated. [[scheduler#Work-order planning helpers#Fall nitrogen and split-N staging]] shows where the recommendations enter work orders.

The two halves also share a guardrail philosophy: unsupported inputs fail closed rather than defaulting to a convenient zero. Crop profiles throw on unknown crops or nutrients; herd helpers cap payloads, preserve the earliest purchase proof when trimming movement history, and treat absent feed-hazard evidence as calm only when the ingredient itself is safe. An agent should read the returned `reason`/`reasons` fields to learn which constraint fired.

## Uptake shapes

Crop nutrient uptake follows stage-shaped curves rather than flat rates.

[[src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes]] returns beta-shaped uptake curves per crop and nutrient. [[src/farmbench/engine/nutrient-demand.ts#CropUptakeBaseline]] anchors total seasonal demand, feeding [[src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake]].

Each shape is an `(alpha, beta)` pair converted to a normalized beta CDF by [[src/farmbench/engine/nutrient-demand.ts#nutrientDemandForGddInterval]], so demand is distributed over the GDD interval actually elapsed rather than applied as a flat per-tick rate. [[src/farmbench/engine/nutrient-demand.ts#cropUptakeBaseline]] publishes gross kg/ha targets — corn at 200 bu/ac carries 258 kg N/ha, soybean at 60 bu/ac carries 252 kg N/ha with a 0.6 biological-fixation fraction — and [[src/farmbench/engine/nutrient-demand.ts#cropPotentialNutrientUptakeKgHa]] converts P2O5/K2O to elemental P/K and scales by realized yield. `applyCropNutrientUptake` credits organic-matter mineralization at 0.125 kg/ha/day per point above 3%, caps soil debit at the actual pool, and combines Liebig sufficiency with burn factors and [[src/farmbench/engine/crop-nutrients.ts#nitrogenFruitSetFactor]]; a missing profile throws rather than silently exporting zero. See [[crop-operations#Nutrient uptake and settlement]].

`cropUptakeShapes` and `cropUptakeBaseline` both return `null` for unsupported crops, and `applyCropNutrientUptake` turns that into a `TypeError` rather than a silent zero — this is what forces a new crop to publish a demand profile before it can draw nutrients. The calibration hooks deliberately label P/K sufficiency and the corn MRTN band `provisional` with external review pending.

## Recommendations

Nitrogen guidance encodes agronomic rules for corn and soybeans.

[[src/farmbench/engine/nutrient-recommendations.ts#cornMRTNNitrogenBand]] returns a calibrated MRTN band for corn (135-160 lb N/ac after soybean at MRTN 148, 185-218 after corn at MRTN 202) from CROP 3073 / Regional CNRC, Iowa State Edition 2024/2025 at the 0.10 price ratio, and [[src/farmbench/engine/nutrient-recommendations.ts#soybeanNitrogenGuidance]] advises on soybeans. The 30-50 lb soybean credit in [[src/farmbench/engine/nutrient-recommendations.ts#SOYBEAN_NITROGEN_CREDIT_BAND]] is already embedded in the corn-after-soybean MRTN, so [[src/farmbench/engine/nutrient-recommendations.ts#cornNitrogenRecommendation]] reports it but never subtracts it twice. [[src/farmbench/engine/nutrient-recommendations.ts#ALFALFA_NITROGEN_CREDIT_BANDS]] holds good/fair/second-year alfalfa credits, and [[src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc]] grosses up N for late-terminated cereal rye.

The bands live in [[src/farmbench/engine/nutrient-recommendations.ts#CORN_MRTN_BANDS]] and are marked provisional: `cornNitrogenRecommendation` nets alfalfa, manure, organic-matter and nitrate credits then adds back the 30 lb immobilization penalty when rye is terminated fewer than 10 days before planting. Soybean guidance deliberately returns `routineNitrogenRateLbNPerAcre: null` — a "no routine N" recommendation is not a calibrated zero rate. The no-double-count rule protects the comparison basis: subtracting the embedded credit twice would recommend an artificially low rate for corn after soybean.

## Timing and retention

Application timing, fall anhydrous limits, and nitrate decay change nutrient value.

[[src/farmbench/engine/nutrient-timing.ts#fallAnhydrousAllowed]] blocks warm-soil fall application. [[src/farmbench/engine/nutrient-timing.ts#wetSpringRetention]] and [[src/farmbench/engine/nutrient-timing.ts#nitrateCreditDecay]] adjust retained nitrogen over time.

Fall anhydrous is refused before day 274 and unless soil is below [[src/farmbench/engine/nutrient-timing.ts#FALL_ANHYDROUS_MAX_SOIL_TEMP_C]] (10 C), because warm soil nitrifies ammonia before the crop can use it. `wetSpringRetention` loses 25% for fall-applied N versus 8% otherwise, scales with precipitation capped at 300 mm, and restores 10 points with an inhibitor, clamping to 0..1. `nitrateCreditDecay` uses a default 60-day half-life. [[src/farmbench/engine/nutrient-timing.ts#splitNitrogenEfficacy]] scores a single upfront pass at 0.67, two applications in the same stage at 0.75, and two distinct stages at 1.0; [[src/farmbench/engine/nutrient-timing.ts#ureaIncorporationEfficacy]] drops unincorporated urea to 0.55 once 15 mm of rain has fallen. P/K/lime/sulfur get [[src/farmbench/engine/nutrient-timing.ts#deferredNutrientGuidance]] instead of invented rates.

[[src/farmbench/engine/nutrient-timing.ts#isTopDressPastCutoff]] treats flowering, grain_fill and mature as too late for corn, soybean, wheat, barley and potato, so a top-dress pass cannot be backdated into a useful stage. [[src/farmbench/engine/nutrient-timing.ts#spreaderUniformityOutcome]] records the actual metered rate when a worn spreader falls short of the planned rate (62% uniformity when worn, 78% after 180 days uncalibrated, 95% otherwise).

## Cohort and animal limits

Cohort and individual detail have explicit caps and paging to bound payloads.

[[src/farmbench/engine/livestock-cohorts.ts#FULL_INDIVIDUAL_TABLE_CAP]] and [[src/farmbench/engine/livestock-cohorts.ts#SENTINEL_SAMPLE_CAP]] bound detail expansion. [[src/farmbench/engine/livestock-cohorts.ts#ANIMAL_PAGE_LIMIT]] bounds observation paging, and the live movement-history cap is [[src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP]] used by [[src/farmbench/engine/livestock-movements.ts#appendHerdMovement]]; the same-valued `MOVEMENT_RECORD_CAP` in [[src/farmbench/engine/livestock-cohorts.ts]] is a legacy constant with no callers.

The caps are 2,500 full per-head rows, 250 sentinels, 50 default page size and 256 movement records; [[src/farmbench/engine/livestock-cohorts.ts#ANIMAL_IDS_PER_OP_CAP]] limits a single individual operation to 100 ids. [[src/farmbench/engine/livestock-cohorts.ts#ensureIndividuals]] keeps mammals (whose caps are ≤100) fully materialized but gives layers and broilers above 2,500 a sentinel sample plus a mean-weight/health distribution, so a large flock does not flood an observation envelope. [[src/farmbench/engine/livestock-movements.ts#movementPage]] clamps pages to 1..200, and `appendHerdMovement` deliberately preserves the earliest purchase row even when trimming to the 256-record window, because purchase proof is a prerequisite for sale paperwork. Because `MOVEMENT_RECORD_CAP` has no callers, only `HERD_MOVEMENT_CAP` changes the live cap. [[src/farmbench/engine/livestock-cohorts.ts#ANIMAL_ERRORS]] publishes the stable codes (`ANIMAL_NOT_FOUND`, `WITHDRAWAL_ACTIVE`, `DEADSTOCK_NOT_SALEABLE`) an individual operation returns. See [[livestock-systems#Movement, processing, and reportables]].

## Body condition and hazards

Body condition scoring and feed-hazard triggers model subtle health drift.

[[src/farmbench/engine/livestock-depth.ts#bodyConditionScore]] scores condition and [[src/farmbench/engine/livestock-depth.ts#bcsTrend]] reports direction. [[src/farmbench/engine/livestock-depth.ts#feedHazardTrigger]] flags dangerous feed, feeding [[livestock-systems#Disease and health]].

`bodyConditionScore` maps live/target weight ratios of 0.9, 0.8, 0.7 and 0.6 to scores 5 through 1. `bcsTrend` fits a least-squares slope with a ±0.05 dead band, reports `steady` with zero slope under two entries, and [[src/farmbench/engine/livestock-depth.ts#nextBcsHistory]] appends nightly only for tracked herds, retaining 14 entries. [[src/farmbench/engine/livestock-depth.ts#feedHazard]] caps nitrate-rich forage at 50 kg, moldy grain at 5 kg, whole cottonseed at 0.5 kg and urea at 0.1 kg per head; [[src/farmbench/engine/livestock-depth.ts#feedSafetyAssay]] calls a lot contaminated at ≥18% moisture or ≤0.4 quality and suspect at ≥14% or ≤0.7. Heat and cold warnings align with the tick's own bands via [[src/farmbench/engine/livestock-depth.ts#HEAT_DANGER_THI]] (80) and `COLD_DANGER_WINDCHILL_C` (-12 C).

[[src/farmbench/engine/livestock-depth.ts#mineralDeficiency]] uses copper 0.5/1.0 kg, selenium 0.1/0.2, zinc 1.0/2.0 and iodine 0.2/0.5 kg CP-equivalent low/medium thresholds, and [[src/farmbench/engine/livestock-depth.ts#contractQualityGrade]] weights body condition 50%, lactation 30% and production 20% before applying prime/choice/standard/utility cutoffs at 0.8/0.6/0.4.

## Reserves and mortality

Feed and water reserves, quality, and daily mortality determine survival under shortage.

[[src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays]] projects days of cover and [[src/farmbench/engine/livestock-reserves.ts#conditionDrift]] ties reserves to condition. [[src/farmbench/engine/livestock-reserves.ts#dailyMortality]] applies shortage mortality, and [[src/farmbench/engine/livestock-reserves.ts#NOMINAL_FEED_VALUE_CENTS_PER_KG]] values stored feed.

The nominal feed value is 30 cents/kg: [[src/farmbench/engine/livestock-reserves.ts#feedQualityFromValue]] treats lots at ≥90% of that as fully usable and floors cheap lots at 0.5. [[src/farmbench/engine/livestock-reserves.ts#waterQualityFromTest]] discounts nitrate over 200 ppm and salinity over 8 ppt; [[src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction]] removes up to 75% of water below -5 C and all of it below -15 C unless heated. `conditionDrift` starts at +0.02/day and subtracts up to 0.35 for water shortfall, 0.25 for feed and 0.2 for disease; `dailyMortality` starts at 0.0002/day, adds cause-specific rates (including missed colostrum and mineral deficiency), and rounds head loss up only at rates ≥0.5. `reserveCoverageDays` returns infinity at zero daily need, which [[src/farmbench/engine/livestock-reserves.ts#UNBOUNDED_DAYS_SENTINEL]] reports as 999 to clients. [[src/farmbench/engine/livestock-reserves.ts#reserveQualityReport]] is the agent-facing roll-up: it emits alerts for low feed quality, frozen water and under-one-day cover using the same quality shares that drive mortality, so an observation cannot disagree with the loss it predicts. These are provisional husbandry inputs derived from price, weather and weight — not new persisted fields. See [[livestock-systems#Nutrition and growth]].
