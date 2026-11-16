# Livestock systems

Genetics, breeding, disease, nutrition, growth, welfare, housing, movement, and processing model animal enterprises in depth.

Detail scales from herd aggregates to individuals, but every path settles through the same ledger and scoring. See [[livestock#Detail levels]] for how detail is selected.

## Genetics and breeding

Breeding windows, gestation, inbreeding limits, and selection goals shape herd quality.

[[src/farmbench/engine/livestock-genetics.ts#DEFAULT_MAX_INBREEDING_PCT]] bounds inbreeding and [[src/farmbench/engine/livestock-genetics.ts#MatingRecommendation]] structures advice. [[src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS]] and [[src/farmbench/engine/livestock-breeding.ts#advanceGestation]] drive reproduction, with [[src/farmbench/engine/livestock-breeding.ts#cullValueCents]] pricing culls.

## Disease and health

Pathogens, quarantine, vaccination, treatment, and withdrawal periods gate sale.

[[src/farmbench/engine/livestock-disease.ts#HERD_PATHOGENS]] lists diseases and [[src/farmbench/engine/livestock-disease.ts#advanceHerdDisease]] advances infection. [[src/farmbench/engine/livestock-disease.ts#vaccinateHerd]] prevents, while [[src/farmbench/engine/livestock-health.ts#recordTreatment]] and [[src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed]] enforce withdrawal.

## Nutrition and growth

Rations, phases, growth curves, and feed conversion translate feed into gain.

[[src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS]] defines rations and [[src/farmbench/engine/livestock-ration.ts#TMR_COMPONENTS]] lists mix components. [[src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES]] and [[src/farmbench/engine/livestock-growth.ts#weightAtAgeKg]] model growth, while [[src/farmbench/engine/livestock-nutrition.ts]] handles minerals and deficiencies.

## Welfare and husbandry

Welfare scores affect premiums, and husbandry tracks discipline, dystocia, and parasites.

[[src/farmbench/engine/livestock-welfare.ts#welfareBand]] names bands and [[src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier]] prices welfare. [[src/farmbench/engine/livestock-husbandry.ts#herdDiscipline]] tracks practices, and [[src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving]] models calving risk.

## Housing and grazing

Housing kinds, paddock rest, and pasture growth constrain stocking and movement.

[[src/farmbench/engine/housing.ts#HOUSING_KINDS]] lists facilities and [[src/farmbench/engine/housing.ts#HOUSING_FULL]] signals overflow. [[src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED]] and [[src/farmbench/engine/grazing.ts#RESIDUAL_MIN_CM]] bound grazing, with [[src/farmbench/engine/housing-grazing.ts#pastureGrowthKgHa]] producing feed.

## Movement, processing, and reportables

Movement records, auction processing, and reportable diseases close the animal lifecycle.

[[src/farmbench/engine/livestock-movements.ts#appendHerdMovement]] logs movement under [[src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP]]. [[src/farmbench/engine/livestock-processing.ts#AUCTION_BID_SPREAD_FRACTION]] prices auctions, and [[src/farmbench/engine/livestock-reportable.ts#REPORTABLE_PATHOGENS]] plus [[src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS]] enforce disease reporting.
