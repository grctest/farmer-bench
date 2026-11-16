# Livestock systems

Genetics, breeding, disease, nutrition, growth, welfare, housing, movement, and processing model animal enterprises in depth.

Detail scales from herd aggregates to individuals, but every path settles through the same ledger and scoring. See [[livestock#Detail levels]] for how detail is selected.

## Genetics and breeding

Breeding windows, gestation, inbreeding limits, and selection goals shape herd quality.

[[src/farmbench/engine/livestock-genetics.ts#DEFAULT_MAX_INBREEDING_PCT]] bounds inbreeding and [[src/farmbench/engine/livestock-genetics.ts#MatingRecommendation]] structures advice. [[src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS]] and [[src/farmbench/engine/livestock-breeding.ts#advanceGestation]] drive reproduction, with [[src/farmbench/engine/livestock-breeding.ts#cullValueCents]] pricing culls. [[src/farmbench/engine/livestock-genetics.ts#selectionIndex]] and [[src/farmbench/engine/livestock-genetics.ts#selectMatings]] rank parents against [[src/farmbench/engine/livestock-genetics.ts#inbreedingCoefficient]], and [[src/farmbench/engine/livestock-genetics.ts#replacementRate]] sets cull-and-replace pressure.

## Disease and health

Pathogens, quarantine, vaccination, treatment, and withdrawal periods gate sale.

[[src/farmbench/engine/livestock-disease.ts#HERD_PATHOGENS]] lists diseases and [[src/farmbench/engine/livestock-disease.ts#advanceHerdDisease]] advances infection. [[src/farmbench/engine/livestock-disease.ts#vaccinateHerd]] prevents, while [[src/farmbench/engine/livestock-health.ts#recordTreatment]] and [[src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed]] enforce withdrawal. [[src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining]] gates sale on the longest outstanding course, [[src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor]] cuts health for contaminated ration, and [[src/farmbench/engine/livestock-disease.ts#herdQuarantined]] blocks movement.

## Nutrition and growth

Rations, phases, growth curves, and feed conversion translate feed into gain.

[[src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS]] defines rations and [[src/farmbench/engine/livestock-ration.ts#TMR_COMPONENTS]] lists mix components. [[src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES]] and [[src/farmbench/engine/livestock-growth.ts#weightAtAgeKg]] model growth, while [[src/farmbench/engine/livestock-nutrition.ts]] handles minerals and deficiencies. [[src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares]] fills feed and water by id order, with [[src/farmbench/engine/livestock-reserves.ts#hungerTierForShare]], [[src/farmbench/engine/livestock-reserves.ts#thirstTierForShare]], and [[src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction]] driving the shortfall outcome; [[src/farmbench/engine/livestock-reserves.ts#reserveQualityReport]] summarizes reserve quality.

## Welfare and husbandry

Welfare scores affect premiums, and husbandry tracks discipline, dystocia, and parasites.

[[src/farmbench/engine/livestock-welfare.ts#welfareBand]] names bands and [[src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier]] prices welfare. [[src/farmbench/engine/livestock-husbandry.ts#herdDiscipline]] tracks practices, and [[src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving]] models calving risk. Undisposed dead stock compounds nightly through [[src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge]] toward [[src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_CAP_CENTS]] with [[src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_PATHOGEN]] outbreak risk, while [[src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill]] blocks quick resale and [[src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision]] gates dose and route. [[src/farmbench/engine/livestock-husbandry.ts#shearingYield]] and [[src/farmbench/engine/livestock-husbandry.ts#shearReliefActive]] credit wool and heat relief.

## Housing and grazing

Housing kinds, paddock rest, and pasture growth constrain stocking and movement.

[[src/farmbench/engine/housing.ts#HOUSING_KINDS]] lists facilities and [[src/farmbench/engine/housing.ts#HOUSING_FULL]] signals overflow. [[src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED]] and [[src/farmbench/engine/grazing.ts#RESIDUAL_MIN_CM]] bound grazing, with [[src/farmbench/engine/housing-grazing.ts#pastureGrowthKgHa]] producing feed. [[src/farmbench/engine/housing.ts#checkHousingCapacity]] enforces headroom, and [[src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa]], [[src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty]], and [[src/farmbench/engine/housing-grazing.ts#overstockingMortalityUplift]] price stocking pressure.

## Movement, processing, and reportables

Movement records, auction processing, and reportable diseases close the animal lifecycle.

[[src/farmbench/engine/livestock-movements.ts#appendHerdMovement]] logs movement under [[src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP]]. [[src/farmbench/engine/livestock-processing.ts#AUCTION_BID_SPREAD_FRACTION]] prices auctions, and [[src/farmbench/engine/livestock-reportable.ts#REPORTABLE_PATHOGENS]] plus [[src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS]] enforce disease reporting. [[src/farmbench/engine/livestock-movements.ts#issueMovementCertificate]] blocks moves under standstill; [[src/farmbench/engine/livestock-processing.ts#auctionFeeSchedule]] and [[src/farmbench/engine/livestock-processing.ts#processorDeliverySlots]] price commission against finite [[src/farmbench/engine/livestock-processing.ts#DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD]] capacity; [[src/farmbench/engine/livestock-reportable.ts#orderStandstill]] and [[src/farmbench/engine/livestock-reportable.ts#depopulationPlan]] apply [[src/farmbench/engine/livestock-reportable.ts#DEPOPULATION_INDEMNITY_RATE]].
