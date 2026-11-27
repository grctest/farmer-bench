# Livestock systems

Genetics, breeding, disease, nutrition, growth, welfare, housing, movement, and processing model animal enterprises in depth.

Detail scales from herd aggregates to individuals, but every path settles through the same ledger and scoring. See [[livestock#Detail levels]] for how detail is selected.

## Genetics and breeding

Breeding windows, gestation, inbreeding limits, and selection goals shape herd quality.

[[src/farmbench/engine/livestock-genetics.ts#DEFAULT_MAX_INBREEDING_PCT]] bounds inbreeding and [[src/farmbench/engine/livestock-genetics.ts#MatingRecommendation]] structures advice. [[src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS]] and [[src/farmbench/engine/livestock-breeding.ts#advanceGestation]] drive reproduction, with [[src/farmbench/engine/livestock-breeding.ts#cullValueCents]] pricing culls. [[src/farmbench/engine/livestock-genetics.ts#selectionIndex]] and [[src/farmbench/engine/livestock-genetics.ts#selectMatings]] rank parents against [[src/farmbench/engine/livestock-genetics.ts#inbreedingCoefficient]], and [[src/farmbench/engine/livestock-genetics.ts#replacementRate]] sets cull-and-replace pressure.

## Disease and health

Pathogens, quarantine, vaccination, treatment, and withdrawal periods gate sale.

[[src/farmbench/engine/livestock-disease.ts#HERD_PATHOGENS]] lists diseases and [[src/farmbench/engine/livestock-disease.ts#advanceHerdDisease]] advances infection. [[src/farmbench/engine/livestock-disease.ts#vaccinateHerd]] prevents, while [[src/farmbench/engine/livestock-health.ts#recordTreatment]] and [[src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed]] enforce withdrawal. [[src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining]] gates sale on the longest outstanding course, [[src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor]] cuts health for contaminated ration, and [[src/farmbench/engine/livestock-disease.ts#herdQuarantined]] blocks movement. Individual and cohort detail add [[src/farmbench/engine/livestock-cohorts.ts#ensureIndividuals]], [[src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir]] for disease spread, [[src/farmbench/engine/livestock-genetics.ts#pedigreeInbreedingPct]] and [[src/farmbench/engine/livestock-cohorts.ts#expressEpd]] for genetics, and [[src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd]] for the sale check. [[src/farmbench/engine/livestock-cohorts.ts#GENETICS_LEDGER_CAP]] bounds the genetics record ledger at 400 to match the advanced-systems invariant cap, so large herds cannot grow a ledger the next tick would reject.

## Nutrition and growth

Rations, phases, growth curves, and feed conversion translate feed into gain.

Layers reach the published 2.0 kg mature weight at day 126 and hold it through the 540-day productive lifespan: [[src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES]] sets the layer market weight equal to its mature weight, so [[src/farmbench/engine/livestock-growth.ts#weightAtAgeKg]] has no post-market jump.

[[src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS]] defines rations and [[src/farmbench/engine/livestock-ration.ts#TMR_COMPONENTS]] lists mix components. [[src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES]] and [[src/farmbench/engine/livestock-growth.ts#weightAtAgeKg]] model growth, while [[src/farmbench/engine/livestock-nutrition.ts]] handles minerals and deficiencies. [[src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares]] fills feed and water by id order, with [[src/farmbench/engine/livestock-reserves.ts#hungerTierForShare]], [[src/farmbench/engine/livestock-reserves.ts#thirstTierForShare]], and [[src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction]] driving the shortfall outcome; [[src/farmbench/engine/livestock-reserves.ts#reserveQualityReport]] summarizes reserve quality. [[src/farmbench/engine/livestock-ration.ts#evaluateRation]] scores a mix against phase needs, with [[src/farmbench/engine/livestock-ration.ts#thermalBandsForDay]], [[src/farmbench/engine/livestock-ration.ts#heatIntakeFactor]] and [[src/farmbench/engine/livestock-ration.ts#sizeWater]] adjusting for weather, [[src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty]] charging transitions, and [[src/farmbench/engine/livestock-ration.ts#assessBunkSpace]] limiting intake. Neonatal care uses [[src/farmbench/engine/livestock-nutrition.ts#giveColostrum]] within [[src/farmbench/engine/livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS]], [[src/farmbench/engine/livestock-nutrition.ts#mineralBalancingDose]] corrects deficiencies, and [[src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning]] with [[src/farmbench/engine/livestock-nutrition.ts#COPPER_TOXICITY_WITHDRAWAL_DAYS]] gates copper dosing. Calibrated species baselines for rations, FCR, mortality and manure removal are in [[src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES]] with [[src/farmbench/engine/calibrated-livestock.ts#feedForGainKg]], [[src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays]] and [[src/farmbench/engine/calibrated-livestock.ts#manureForDays]]. Reportable-disease standstills, holds, depopulation zones and indemnity plus injectable/feed/milk withdrawal clocks are in [[src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE]] and [[src/farmbench/engine/calibrated-livestock.ts#ANTIBIOTIC_WITHDRAWAL_DAYS]], re-exported from [[src/farmbench/engine/livestock-reportable.ts]].

## Welfare and husbandry

Welfare scores affect premiums, and husbandry tracks discipline, dystocia, and parasites.

[[src/farmbench/engine/livestock-welfare.ts#welfareBand]] names bands and [[src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier]] prices welfare. [[src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD]] is the floor, [[src/farmbench/engine/livestock-welfare.ts#welfareIndex]] aggregates the score, [[src/farmbench/engine/livestock-welfare.ts#farmMeetsWelfareStandard]] gates the premium, and [[src/farmbench/engine/livestock-welfare.ts#transportWelfare]] extends it to movement. [[src/farmbench/engine/livestock-husbandry.ts#herdDiscipline]] tracks practices, and [[src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving]] models calving risk. Undisposed dead stock compounds nightly through [[src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge]] toward [[src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_CAP_CENTS]] with [[src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_PATHOGEN]] outbreak risk, while [[src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill]] blocks quick resale and [[src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision]] gates dose and route. [[src/farmbench/engine/livestock-husbandry.ts#shearingYield]] and [[src/farmbench/engine/livestock-husbandry.ts#shearReliefActive]] credit wool and heat relief.

## Housing and grazing

Housing kinds, paddock rest, and pasture growth constrain stocking and movement.

[[src/farmbench/engine/housing.ts#HOUSING_KINDS]] lists facilities and [[src/farmbench/engine/housing.ts#HOUSING_FULL]] signals overflow. [[src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED]] and [[src/farmbench/engine/grazing.ts#RESIDUAL_MIN_CM]] bound grazing, with [[src/farmbench/engine/housing-grazing.ts#pastureGrowthKgHa]] producing feed. [[src/farmbench/engine/housing.ts#checkHousingCapacity]] enforces headroom, and [[src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa]], [[src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty]], and [[src/farmbench/engine/housing-grazing.ts#overstockingMortalityUplift]] price stocking pressure. [[src/farmbench/engine/grazing.ts#checkRotation]] and [[src/farmbench/engine/grazing.ts#grazePaddock]] enforce rest and residual limits, [[src/farmbench/engine/grazing.ts#restPaddockGrowth]] and [[src/farmbench/engine/grazing.ts#PARASITE_DECAY_PER_REST_DAY]] recover pasture between bouts, and [[src/farmbench/engine/grazing.ts#manureHandlingEconomics]] prices captured manure.

## Movement, processing, and reportables

Movement records, auction processing, and reportable diseases close the animal lifecycle.

[[src/farmbench/engine/livestock-movements.ts#appendHerdMovement]] logs movement under [[src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP]]. [[src/farmbench/engine/livestock-processing.ts#AUCTION_BID_SPREAD_FRACTION]] prices auctions, and [[src/farmbench/engine/livestock-reportable.ts#REPORTABLE_PATHOGENS]] plus [[src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS]] enforce disease reporting. [[src/farmbench/engine/livestock-movements.ts#issueMovementCertificate]] blocks moves under standstill; [[src/farmbench/engine/livestock-processing.ts#auctionFeeSchedule]] and [[src/farmbench/engine/livestock-processing.ts#processorDeliverySlots]] price commission against finite [[src/farmbench/engine/livestock-processing.ts#DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD]] capacity; [[src/farmbench/engine/livestock-reportable.ts#orderStandstill]] and [[src/farmbench/engine/livestock-reportable.ts#depopulationPlan]] apply [[src/farmbench/engine/livestock-reportable.ts#DEPOPULATION_INDEMNITY_RATE]]. `send_to_processing` is the livestock-carcass delivery tool: it prices layers at the `spent-hens` per-head rate and weight-graded meat species per head, never at cull-cow value, and applies the same withdrawal and quarantine sale gates as `sell_product`. Finished value-added goods are not carcass deliveries; they sell through `sell_product` or `sell_direct` from the finished-good register.

## Routine procedures

Routine husbandry procedures are paid, skill-gated herd actions with bounded records and seeded complications.

[[src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES]] defines dehorning, castration, tagging, hoof trimming and dental checks; [[src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure]] gates on operator skill and cash, posts the cost, rolls a complication on the `husbandry.routine` stream, and appends a bounded record to the herd. The existing `manage_livestock` action table dispatches these actions. Vet calls, pregnancy checks and birth assistance remain unchanged except that their fee postings now derive `finance.cashCents` from the freshly posted ledger, so the next tick's cash/ledger invariant holds.

[[src/farmbench/engine/animal-enterprises.ts#shearWool]] takes an annual wool clip into a saleable lot, and `husbandry_task shear` honours the same `woolLastShearYearIndex` gate so the two paths cannot double-credit one clip; [[src/farmbench/engine/animal-enterprises.ts#buildFishPond]], [[src/farmbench/engine/animal-enterprises.ts#stockFishPond]], [[src/farmbench/engine/animal-enterprises.ts#harvestFishPond]] and [[src/farmbench/engine/animal-enterprises.ts#sellFish]] implement a bounded this-year aquaculture cycle with published provisional prices.

## Preventive herd health

Optional per-herd schedules turn vaccination, pregnancy checks, lameness scoring, faecal egg counts and somatic-cell tests into paid, skill-gated decisions.

[[src/farmbench/engine/herd-health-programme.ts#HEALTH_TASKS]] publishes the task costs, intervals and skill floors; [[src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme]] adds or reschedules a bounded task on the herd's optional `healthProgramme` seam. [[src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic]] charges the veterinary account, draws a noisy result on the `health.treatment` stream, records it, and routes vaccination through [[src/farmbench/engine/livestock-disease.ts#vaccinateHerd]]. [[src/farmbench/engine/herd-health-programme.ts#dueHealthTasks]] and [[src/farmbench/engine/herd-health-programme.ts#healthProgrammeCoverage]] drive agent alerts in [[src/farmbench/engine/observe.ts#buildObservation]]; the `schedule_health_programme`, `run_herd_diagnostic` and `get_herd_health_status` tools expose the surface.

## Species-specific husbandry

Poultry, small-ruminant and guardian-dog herds can be enabled for a set of paid chores that change real herd state.

[[src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES]] publishes brooder checks, litter management, egg collection, hoof and parasite checks, and guardian-dog walks with costs, intervals and health effects. [[src/farmbench/engine/species-husbandry.ts#registerSpeciesDetail]] enables the optional herd seam with a species gate; [[src/farmbench/engine/species-husbandry.ts#performSpeciesChore]] charges the labour account and updates litter condition, egg product units or check stamps. [[src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts]] drives due-work alerts. Tools: `register_species_detail`, `perform_species_chore`, `get_species_status`.

## Advanced reproduction

Synchronisation with timed AI and embryo transfer extend the existing `breed` action; pregnancy checks and natural service remain in their existing handlers.

[[src/farmbench/engine/advanced-reproduction.ts#SYNC_PROTOCOLS]] publishes ovsynch, presynch and cosynch with cost, interval and efficacy; [[src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol]] books one paid protocol on a breedable herd. [[src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight]] resolves timed AI at Night using [[src/farmbench/engine/livestock-ration.ts#conceptionProbability]] on the `breeding.conception` stream. [[src/farmbench/engine/advanced-reproduction.ts#transferEmbryo]] performs a paid, seeded donor-to-recipient transfer, and [[src/farmbench/engine/advanced-reproduction.ts#advancedReproductionAlerts]] surfaces pending AI. Tools: `schedule_sync_protocol`, `transfer_embryo`, `get_advanced_reproduction_status`.

## Predation and barn hygiene

An optional per-herd seam adds seeded predation risk, priced controls, a dead-stock disposal choice and barn-hygiene rounds.

[[src/farmbench/engine/predation.ts#registerPredation]] opts a herd in; [[src/farmbench/engine/predation.ts#predationRisk]] combines seasonal `predation` draws with decaying control efficacy, and [[src/farmbench/engine/predation.ts#advancePredationNight]] posts bounded kill/injury events with the death movement ledger so existing disposal clocks still see them. [[src/farmbench/engine/predation.ts#chooseDisposalMethod]] and [[src/farmbench/engine/predation.ts#predationIntroductionMultiplier]] feed a single multiplier into the existing disease-introduction path in [[src/farmbench/engine/livestock-disease.ts#advanceHerdDisease]]. [[src/farmbench/engine/predation.ts#checkBarnHygiene]] stamps care ledgers and sets bedding/pest counters, while [[src/farmbench/engine/predation.ts#installPredatorControl]] gates lethal trapping on a permit. [[src/farmbench/engine/predation.ts#predationAlerts]] feeds [[src/farmbench/engine/observe.ts#buildObservation]]; the tool group is [[src/farmbench/tools/registry/predation.ts#predationToolEntries]] (`manage_predation`) and [[src/farmbench/engine/state/invariants-livestock.ts#assertPredationState]] validates the seam.

## Herd-work days

An optional seam books mustered hoof-trim, weigh and FEC-directed drench sessions and tracks a vaccine fridge cold chain.

[[src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay]] books a priced muster, [[src/farmbench/engine/herd-work.ts#runWeighSession]] updates average weight from a seeded reading, defaulting an unweighed herd to the species baseline in [[src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_WEIGHT_KG]] so a weigh session cannot invent a 500 kg sheep and inflate cull revenue, and [[src/farmbench/engine/herd-work.ts#runDrenchDecision]] reuses `drenchEfficacy` and `recordTreatment` with a compounding resistance accumulator. [[src/farmbench/engine/herd-work.ts#advanceHerdWorkNight]] warms the fridge without power, lowering `vaccineEfficacy`. Tools are [[src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries]] (`manage_herd_work`).

### Vaccine efficacy after fridge excursions

[[src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy]] returns bounded `[0,1]` vaccine potency after fridge excursions, computed as `max(0, 1 - excursions * 0.1)`.

The excursion count is read from `state.extendedSystems?.herdWork?.fridgeExcursions`, so a run with no herd-work seam gets full efficacy. Each night [[src/farmbench/engine/herd-work.ts#advanceHerdWorkNight]] warms the fridge when power is unavailable and increments the counter once the temperature reaches the excursion threshold; this is the cold-chain breach the [[livestock-systems#Herd-work days]] section describes. The value is consumed by [[src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic]], which rolls on the `health.treatment` stream and treats a vaccination as effective only when the roll falls below the returned efficacy. Ten or more excursions collapse efficacy to zero, making further vaccination ineffective. The function is re-exported from [[src/farmbench/engine/herd-work.ts]] for callers using the herd-work barrel.

## Forage test turnaround

[[src/farmbench/engine/forage-constants.ts#FORAGE_TEST_TURNAROUND_DAYS]] fixes the lab turnaround for a paid forage analysis at three days and is kept dependency-free so engine modules can share it without an import cycle.

[[src/farmbench/engine/forage.ts#testForageLot]] charges the test and stamps its result day as `clock + FORAGE_TEST_TURNAROUND_DAYS`; [[src/farmbench/engine/forage.ts#advanceForageNight]] resolves the seeded RFV result on that day and revalues the lot. The same constant is published to agents as `labTurnaroundDays` by [[src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries]] and is borrowed as `dueDays` for the postal `lab_report` template in [[src/farmbench/engine/letters.ts#LETTER_TEMPLATES]], so a mailed analysis and a real lab test share one timing number. It lives in its own module rather than in `forage.ts` because both the forage engine and the letters engine import it.
