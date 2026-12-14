# Digest C05 - livestock-core
Scope: 10 audits (entity-readiness/animals: beef cattle, dairy, feedlot, swine, sheep, poultry, fish, bees, guardian dog). Severity totals: C1 H16 M43 L57 I0.
Audits digested: beef-cow-calf, broiler, dairy-cow, feedlot-cattle, fish-pond, guardian-dog, honey-bees, layer-hen, sheep, swine

## Clusters
### K1. Guardian-dog identity is unenforced at the auction outlet and several persisted fields have no consumer (C1 M1 L5; 7 findings across 1 audit)
- Root cause: The no-product identity is enforced on product and processor paths, but the live auction prices any herd from `herd.valueCents/head`; guardian fields (`workingAnimal`, `guardianHerdIds`, yard housing) are persisted without a reader, and three brief premises are stale.
- Modules/files: `registry-livestock-depth.ts#manageLivestockDepth`/`#auctionBookValueCentsPerHead`; `registry-livestock-sales.ts` (`workingAnimal` writer); `livestock-welfare.ts#herdWelfare`; `predation.ts#assignedGuardianReduction`; `livestock-constants.ts#HERD_HOUSING_CAPS`.
- Representative findings: `entity-readiness/animals/guardian-dog#GD-04` - the auction outlet pays cash for a guardian dog; `entity-readiness/animals/guardian-dog#GD-05` - `workingAnimal` is persisted but never read; `entity-readiness/animals/guardian-dog#GD-06` - a `yard` herd is scored as confined; `entity-readiness/animals/guardian-dog#GD-08` - a dead dog's id remains in `guardianHerdIds`.
- Fix sketch: Refuse `guardian_dog` (and any species without a `CULL_PRODUCT_BY_SPECIES` entry) in auction/sell/cull with `NO_SALE_OUTLET` pointing at euthanasia/disposal; consume or delete `workingAnimal`; map `housing === 'yard'` to outdoor welfare points; prune dead ids; correct the brief/lat text for `assign_guardian`, the species walk chore and the existing housing cap.
- Acceptance: `auction` on a dog returns `NO_SALE_OUTLET` with cash and head unchanged while a swine auction still settles; a secured yard scores as outdoor; a dead dog disappears from the list; docs name the live tools.
- Priority: P0 - the Critical is a cash-for-no-product outlet; the rest is identity/state fidelity.

### K2. The herd aggregate is one age/weight clock; calving and placement overwrite it (H3 M3 L3; 9 findings across 5 audits)
- Root cause: `advanceHerdGestation` folds the litter into the dam herd and returns `daysSinceBirth: 0`, `placeChicks` stamps day 0 and chick weight on the whole herd, and `removeHeadAndValue` leaves `avgWeightKg`; with no offspring cohort, parity or born date, breed/wean/cull/milk gates all read one mashed clock.
- Modules/files: `livestock-breeding.ts#advanceHerdGestation`; `poultry.ts#placeChicks`, `#advanceLayerProgramNight`; `livestock-tick.ts#advanceHerdForTick`; `livestock-value.ts#removeHeadAndValue`; `livestock-tick-helpers.ts#productUnitsPerHead`; `registry-livestock-husbandry.ts#breedLivestock`; `livestock-cohorts.ts#cullClassForHerd`.
- Representative findings: `entity-readiness/animals/beef-cow-calf#C-F01` - calving folds the calf into the dam herd and resets the whole herd's age; `entity-readiness/animals/broiler#B-F02` - overlapping batches share one herd age/weight clock; `entity-readiness/animals/dairy-cow#DC-04` - a mature cow cannot re-breed for 450 days after calving; `entity-readiness/animals/sheep#SHP-07` - a mature ewe cannot re-breed at the 40-day voluntary wait.
- Fix sketch: Persist an offspring cohort (head, birth day, weight curve) and a mature parity/born date; never write `daysSinceBirth: 0` onto the dam herd; track `milkingHead` separately; derive herd age/weight as a head-weighted mean over cohorts and recompute on removal; apply `minAgeDays` only to never-bred animals.
- Acceptance: A cow that calves at 1,000 days is still 1,000 days old and weans its calf at 180 days; a second broiler batch does not inherit the first's age/weight; a ewe 45 days post-lambing breeds; a 10-day calf is still refused at market weight.
- Priority: P0 - state corruption in the core lifecycle clock across five entities.

### K3. Reportable disease orders are not authoritative end to end (H1 M4; 5 findings across 4 audits)
- Root cause: A paid vet clears the entire reportable record (HPAI/ASF/PRRS) including quarantine and radius, the standstill radius fails open for a second swine herd, and the natural poultry HPAI draw exists but publishes no report prompt, so the catastrophe chain is half automatic and half bypassable.
- Modules/files: `livestock/call-vet.ts#callVetLivestock`; `livestock-disease.ts#clearHerdDisease`, `#advanceHerdDisease`; `livestock-sale-gate.ts#persistedZoneDistanceMiles`; `livestock-reportable.ts#orderStandstill`, `#depopulationPlan`; `livestock-tick.ts#advanceHerdForTick`.
- Representative findings: `entity-readiness/animals/swine#SW-H1` - a reportable ASF/PRRS lock is cleared early by a paid vet visit; `entity-readiness/animals/dairy-cow#DC-08` - HPAI quarantine is clearable by vet; `entity-readiness/animals/swine#SW-M5` - the ASF/PRRS radius fails open for a second swine herd; `entity-readiness/animals/broiler#B-F03` - a natural HPAI draw exists; control zone/depopulation need an explicit report.
- Fix sketch: Keep `high_path_ai`/`asf`/`prrs` orders until `daysRemaining` reaches 0 or depopulation runs, refusing vet scripts with a code naming `depopulate`; treat an unresolved distance as inside a swine radius (or resolve all farm herds to 0); alert `manage_livestock action=report_disease` on natural infection and test the infection -> report -> depopulate chain.
- Acceptance: `call_vet` on an ASF or HPAI herd is refused and the standstill/radius remain while a respiratory infection still clears; a second swine herd is refused `STANDSTILL_BLOCK`; a seeded HPAI infection blocks sale, exposes the report action and pays indemnity once after depopulation.
- Priority: P1 - a quarantine bypass and a half-wired catastrophe, both High-impact.

### K4. The two carcass outlets settle the same herd on different weight bases (H2; 2 findings across 2 audits)
- Root cause: `send_to_processing` applies a dressing share, a catalog carcass price and the weighed-pen/acceptance gates, while `process_livestock` mints from live `avgWeightKg` with no dressing share and falls back to a species default weight.
- Modules/files: `tools/registry/markets.ts` broiler/feedlot branches; `tools/registry/animal-care.ts#process_livestock`; `animal-enterprises.ts#livestockProductLotAmounts`.
- Representative findings: `entity-readiness/animals/broiler#B-F01` - carcass outlets disagree on weight basis; `entity-readiness/animals/feedlot-cattle#FF-F03` - carcass outlets disagree on weight basis.
- Fix sketch: Extract one `carcassSettlementForHerd(herd, species)` returning `{weightLb, dressingShare, grade, grossCents}` and call it from both outlets; add the `avgWeightKg > 0` weighed-pen gate to the farm outlet for broiler/swine/feedlot.
- Acceptance: The same herd and head yield identical cents at either outlet; an unweighed, withdrawn or diseased batch is refused at both with the same code.
- Priority: P1 - one animal has two prices and the outlet choice dominates management.

### K5. Breeding state, age and genetics gates disagree or are advisory only (H2 M2 L5; 9 findings across 3 audits)
- Root cause: `buy_livestock` hardcodes `bred = false` while scheduling a parturition forecast, `daysOpen` is read but never written so any `open` status culls immediately, and multi-trait/inbreeding/season gates are advisory or absent while purchased sheep carry no age.
- Modules/files: `registry-livestock-sales.ts#buyLivestock`; `livestock-cohorts.ts#cullClassForHerd`; `state/herd-state.ts#daysOpen`; `livestock-genetics.ts#selectionIndex`, `#selectMatings`; `registry-livestock-husbandry.ts#breedLivestock`; `livestock-growth.ts#advanceReproduction`; `dairy-operations.ts#REBREEDING_WAIT_DAYS`.
- Representative findings: `entity-readiness/animals/beef-cow-calf#C-F02` - a purchased "bred" cow is silently open; `entity-readiness/animals/beef-cow-calf#C-F03` - `daysOpen` has no writer and every open status is an immediate `open_cow` cull; `entity-readiness/animals/sheep#SHP-12` - the inbreeding ceiling is advisory only; `entity-readiness/animals/beef-cow-calf#C-F05` - sire EPD consequences stop at birth weight/dystocia.
- Fix sketch: Seed `breeding` from a valid `daysBred` (or echo it as ignored) and derive `daysOpen` from persisted dates, requiring `open && daysOpen > 90` for `open_cow`; feed weaning/yearling/marbling EPDs into growth and grade within the cap or call `selectionIndex` from `breedLivestock`; enforce the inbreeding ceiling and a ewe season in the live breed action; give purchased sheep a real `purchase_age_days`; make `advanceReproduction` read `BREEDING_WINDOWS` and keep one voluntary-wait authority.
- Acceptance: Buying with `daysBred: 200` yields `bred` and a calf 83 days later while a bred cow is never `open_cow`; a half-sib mating is refused; two sires with different weaning EPDs produce different bounded growth; advisory gates report 240 for ewe/sow.
- Priority: P1 - wrong cull/breed decisions and a paid purchase that lies about state.

### K6. Growth curves and feedlot phase bands conflate age with days-on-feed (H1 M2 L2; 5 findings across 3 audits)
- Root cause: `SPECIES_GROWTH_CURVES.feedlot.daysToMarket` doubles as purchase age (the curve says 650 kg at the 180-day purchase), cattle phase is keyed to absolute age so a 180-day feeder finishing 180 days never leaves `grower`, the broiler curve jumps from 3.5 to 4.2 kg at day 64, and the layer market weight is documented 1.8 kg against source 2.0.
- Modules/files: `livestock-growth.ts#SPECIES_GROWTH_CURVES`, `#weightAtAgeKg`; `livestock-ration.ts#cattlePhaseForAgeDays`; `livestock-husbandry.ts#herdDiscipline`; `registry-livestock-sales.ts#buyLivestock`; `registry-livestock.ts` feed handler.
- Representative findings: `entity-readiness/animals/feedlot-cattle#FF-F02` - age-based phase bands make the finishing sequence unreachable; `entity-readiness/animals/feedlot-cattle#FF-F04` - the 180-day growth curve is also the purchase age; `entity-readiness/animals/broiler#B-F04` - post-market `weightAtAgeKg` jump; `entity-readiness/animals/layer-hen#L-F06` - layer market weight is 2.0 kg, not 1.8.
- Fix sketch: Separate age-from-birth from days-on-feed: track `daysOnFeed` for feedlot phase and finishing gain, use an age-based curve for readouts, hold `marketWeightKg` when `lifespanDays <= daysToMarket`, delete the dead `phaseGainFactor` local, and correct the 1.8 kg claim (or change the curve and every consumer together).
- Acceptance: At feedlot placement (age 180) the curve reads ~380 kg and after 180 days on feed ~650 kg with finisher factor 1; `weightAtAgeKg('broiler', 64) === 3.5`; `weightAtAgeKg('layer', 500) === 2`.
- Priority: P1 - the High actively penalizes correct finishing; the rest misprices readouts.

### K7. The layer lifecycle is opt-in and strictly penalized (H1; 1 finding across 1 audit)
- Root cause: An unregistered layer flock gets the full 0.85 units/head/day with no age, light or molt term, while registering applies multipliers all <= 1, so rational agents ignore the entity's core lifecycle.
- Modules/files: `livestock-tick-helpers.ts#herdSufficiency`, `#productUnitsPerHead`; `poultry.ts#layerLayMultiplier`, `#layerProductionFactor`.
- Representative findings: `entity-readiness/animals/layer-hen#L-F01` - opt-in poultry lifecycle is a strict lay penalty; unregistered flocks bypass it.
- Fix sketch: Derive a default laying factor from `herd.daysSinceBirth` for unregistered flocks (or make registration a prerequisite with a pullet ramp), and ensure registration never pays less than the unregistered baseline at the same age and light.
- Acceptance: Two identical 60-hen flocks at 14 h produce the same or more when registered and a molting flock produces less than a healthy one; an 8 h flock never out-produces a 14 h flock.
- Priority: P1 - the advertised lifecycle is economically dominated.

### K8. Copper dosing, withdrawal records and the vet fee are wired inconsistently (H2 M2 L1; 5 findings across 1 audit)
- Root cause: The nightly copper dose attributes a persisted reserve to the active feed lot without consuming it or posting a ledger entry, per-head withdrawal stamps are invisible to `herdWithdrawalActive` and the day-to-tick conversion is one day late, and vet fees post without a cash check while a vet visit leaves per-head copper stamps undisclosed.
- Modules/files: `livestock-nutrition.ts#applyNightlyCopperDose`, `#applyCopperPoisoning`; `food-safety.ts#herdWithdrawalActive`; `livestock-cohorts.ts#checkAnimalSaleAllowed`; `registry-livestock.ts#feedLivestock`; `registry-livestock-followups.ts#mineralsFollowup`; `livestock/call-vet.ts#callVetLivestock`.
- Representative findings: `entity-readiness/animals/sheep#SHP-01` - nightly copper dose re-poisons from a persisted reserve with no vet posting; `entity-readiness/animals/sheep#SHP-02` - per-head copper withdrawal does not block wool sales; `entity-readiness/animals/sheep#SHP-03` - per-animal withdrawal tick conversion is one day late; `entity-readiness/animals/sheep#SHP-04` - copper vet fee posts without a cash check.
- Fix sketch: Persist the supplemented product on `HerdMineralState`, consume the assessed kilograms and post one once-keyed vet entry per dose; scan individual withdrawal stamps (or write one aggregate treatment) from `herdWithdrawalActive`; use `yearIndex*1460 + (day-1)*4`; settle vet costs through `payOrAccrue` and disclose the remaining copper withdrawal in the vet result.
- Acceptance: A sheep-mineral reserve adds no new deaths, withdrawal extension or posting while a mineral-mix source posts exactly one vet entry per lot/day; copper-dosed wool is refused until day 28 and a day-29 stamp clears that morning; a cashless farm gets a payable instead of negative cash.
- Priority: P1 - ongoing head loss and a residue-compliance bypass.

### K9. Dairy operations have duplicated or unreachable authorities for price, quality, collection and chores (H1 M4 L3; 8 findings across 1 audit)
- Root cause: Milk is priced 2.2x its documented anchor, dry-off at day 245 contradicts the 305-day lactation/RHA, two SCC tables and three mastitis-withdrawal values disagree, collection does not require a bulk tank, and the documented lactation curve and tank chore are dead.
- Modules/files: `catalog/data/products/livestock.json` milk row; `registry-livestock-sales.ts#livestockProductBaseQuoteCents`; `dairy-operations.ts#DAIRY_DRY_OFF_LACTATION_DAY`, `#MILK_SCC_THRESHOLDS`, `#lactationCurveFraction`; `calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt`, `#woodLactationYieldLbPerDay`, `#CALIBRATED_DAIRY`; `livestock-husbandry.ts#TREATMENT_PRODUCT_RULES`; `registry-livestock.ts#collectLivestock`; `care.ts#CARE_TASK_SPECS`.
- Representative findings: `entity-readiness/animals/dairy-cow#DC-03` - milk catalog price is 2.2x its documented anchor; `entity-readiness/animals/dairy-cow#DC-01` - dry-off authority: day 245 vs the 305-day lactation; `entity-readiness/animals/dairy-cow#DC-02` - two SCC authorities; `entity-readiness/animals/dairy-cow#DC-05` - three mastitis-antibiotic withdrawal values.
- Fix sketch: Set milk to 19c/lb (or a kg unit with conversion) and assert the unit; dry off at `next calving - 60` or publish the 245-day window and recompute the RHA; import one SCC table into both gates; keep a separate milk withdrawal in hours used by every mastitis path; require a delivered bulk tank for collection; delete or correct the uncalled curve; add a `tank_check` chore reading `tankTempC`.
- Acceptance: 25 lb/day settles at 475c before quality with fat/protein/SCC multipliers still applied; a 450k cow is treated the same at collection and settlement; milk returns after ~4 days while meat stays held; no tank refuses collection naming `buy_machine`.
- Priority: P1 - the High overpays every milk sale; the rest are quality and compliance drift.

### K10. Grade-C fish lots have no lawful outlet and the fish product surface is incomplete (H1 L2; 3 findings across 1 audit)
- Root cause: The sole fish outlet refuses every grade-C lot although the 0.85 multiplier is published, no `fish` catalog row exists, and one unsound lot refuses a whole sale request.
- Modules/files: `animal-enterprises.ts#fishLotConsumptionBlock`, `#sellFish`, `#FISH_GRADE_MULTIPLIER`; `catalog/data/products/*`; `state/invariants-extra.ts`.
- Representative findings: `entity-readiness/animals/fish-pond#FP-06` - grade-C fish lots are unsellable and undisposable; `entity-readiness/animals/fish-pond#FP-13` - `fish` has no catalog product identity; `entity-readiness/animals/fish-pond#FP-14` - one unsound fish lot refuses the entire sale request.
- Fix sketch: Settle C lots at 0.85 (keep the hard refusal for `dead`) or add a disposal path posting the loss; add a `fish` product row (livestock, lb) read by `sellFish`; consume only sound lots and report unsound ids with a partial-sale alternative.
- Acceptance: A grade-C pond either pays `lb * 500 * 0.85` or is explicitly disposed with a posted loss and zero inventory; a grade-A lot still pays 550c/lb and a dead lot is still refused; one A lot plus one C lot can sell the A quantity.
- Priority: P1 - a whole crop can be stranded in NAV.

### K11. Manure is priced but has no herd-to-lot sale outlet (M4; 4 findings across 4 audits)
- Root cause: `herd.manureKg` accrues in the tick, but only land application and paid removal exist; the 2c/kg catalog price is unreachable and the byproduct stage's "applied or sold" is half present.
- Modules/files: `livestock-tick.ts` manure accrual; `tools/registry/manure.ts#applyManure`; `registry-livestock.ts#removeManureLivestock`; `catalog/data/products/livestock.json`.
- Representative findings: `entity-readiness/animals/beef-cow-calf#C-F06` - manure has no herd-to-lot sale outlet; `entity-readiness/animals/broiler#B-F07`; `entity-readiness/animals/feedlot-cattle#FF-F07`; `entity-readiness/animals/layer-hen#L-F05` - same defect.
- Fix sketch: Add a transfer/sale action that mints a `manure` lot at catalog value from `herd.manureKg` under the winter/setback gates (one-keyed), or remove the catalog price and document land application as the only outlet.
- Acceptance: 100 kg sold at 2c/kg posts 200c once and a retry cannot resell it; stale bedding cannot be booked as saleable manure.
- Priority: P2 - dead catalog value and a missing byproduct outlet, no cash mint.

### K12. Chore handlers check worker availability but never consume hours or post wages (M2; 2 findings across 2 audits)
- Root cause: Bee and pond chore paths use a pure availability predicate; they reserve no hours, update no shift load and post no wage, the pond care charge is booked to `feed`, and `CARE_TASK_SPECS.pond` is unreachable through the herd-only `recordCareTask`.
- Modules/files: `labor-system.ts#beeChoreWorkerAvailable`; `registry-livestock-bees-actions.ts#beeChoreBlocked`; `animal-enterprises.ts#careForFishPond`, `#aerateFishPond`, `#treatFishPond`; `care.ts#CARE_TASK_SPECS`, `#recordCareTask`.
- Representative findings: `entity-readiness/animals/fish-pond#FP-02` - pond chores do not bind labour; `entity-readiness/animals/honey-bees#HB-06` - bee chores check availability but never consume hours or post wages.
- Fix sketch: Reserve the chore hours on the chosen worker (or post a labour debit/cash credit at the loaded rate), extend `recordCareTask` or a pond recorder to address ponds, charge overtime per excess chore rather than once per phase, and add the worker gate to pond repair.
- Acceptance: Two 2-hour chores leave 4 fewer available hours and post 4 hours of cost; a 10th bee chore posts a second overtime charge; a blocked chore charges nothing and names a reachable recovery tool.
- Priority: P2 - unpriced labour across two subsystems, no direct mint.

### K13. The wildflower bloom calendar mixes a January-based month scale with March-based run days (H1 L1; 2 findings across 1 audit)
- Root cause: `apiaryBloomActive` computes `(month-1)*30 + day` while run day 1 is March 1, shifting every window about two months, so the gap penalty is applied during the real spring bloom and removed in late autumn; potato is also listed as a bloom crop with zero pollination sensitivity.
- Modules/files: `bees.ts#apiaryBloomActive`; `core/calendar.ts#calendarDateFromRunDay`; `observe-views.ts` (`bloomCalendar`); `apiary-quality.ts#BLOOM_CROPS`; `bees.ts#CROP_POLLINATION`.
- Representative findings: `entity-readiness/animals/honey-bees#HB-01` - wildflower bloom calendar is compared with crop-year run days on a January-based month scale; `entity-readiness/animals/honey-bees#HB-14` - potato is a bloom crop with zero pollination sensitivity.
- Fix sketch: Convert each window with `runDayFromCalendarDate` (or convert the run day with `janDayOfYearFromRunDay`) in both the engine and the observation projection, and reconcile `BLOOM_CROPS` with `CROP_POLLINATION`.
- Acceptance: On `runDayFromCalendarDate(4, 15)` `apiaryBloomActive` is true and a non-blooming field keeps multiplier 1; December 1 is false; a flowering potato field either changes its pollination factor or is not advertised as bloom.
- Priority: P1 - the High inverts the nectar penalty for most of the season.

### K14. Apiary contracts and state machine have unwritten gates, contradictory cash bases and dead branches (M4 L8; 12 findings across 1 audit)
- Root cause: Settlement demands same-day flowering despite recorded overlap, the booking deposit is posted as a receipt but gated as a payment, the calendar-fallback offer creates no delivery seam, `lastSplitTick` has no writer, and several fields/branches (water stamps, winter survivors, population floor, winter write-off, dead fee, no predation) are unreachable or inert.
- Modules/files: `bees.ts#createApiarySystem`, `#updateColony`, `#deriveWinterRisk`; `apiary-gates.ts#splitGate`, `#splitRecoveryUntilTick`; `registry-apiary-contracts.ts#manageApiaryContracts`, `#pollinationOffers`; `registry-livestock-bees-actions.ts#manageBeesSplit`; `catalog/data/apiary/apiary.json`.
- Representative findings: `entity-readiness/animals/honey-bees#HB-02` - contract settlement requires current-day flowering on top of recorded bloom overlap; `entity-readiness/animals/honey-bees#HB-03` - booking-deposit cash gate contradicts the cash-receipt ledger posting; `entity-readiness/animals/honey-bees#HB-05` - split recovery gate reads `lastSplitTick`, which nothing writes; `entity-readiness/animals/honey-bees#HB-16` - winter-killed colonies leave the apiary ledger asset uncredited.
- Fix sketch: Settle delivery on `bloomOverlapDays > 0` (use same-day flowering only to scale `feeFactor`); pick one deposit basis and post it consistently; mark the fallback offer booking-only or settle it on live colonies; write `lastSplitTick` after a split; floor population to 0 below viability; post a once-keyed winter `losses`/`apiary` entry; consume or delete the dead fee/water fields; add an apiary predation hazard or document its absence.
- Acceptance: A delivered contract settles even when bloom ended before `endDay`, while zero overlap still pays the 25% booking share; a cashless farm can accept a rent-out offer and replays never double-post; a second split inside recovery is refused; a starved colony reaches 0 and is reported dead; winter loss reduces the apiary asset exactly once.
- Priority: P2 - many dead branches and a delivery under-payment, no direct mint.

### K15. Thermal authority is species-blind and no species-specific heat alert or chore exists (M2 L5; 7 findings across 6 audits)
- Root cause: `HEAT_BANDS` (32 C onset, 35 C mortality) are global and applied to every species, while `observe-alerts` only publishes a generic forecast band, so poultry/dairy/dog/sheep/swine heat risk is understated and no alert names ventilation, water, shearing, shelter or a ventilation chore.
- Modules/files: `livestock-ration.ts#thermalBandsForDay`, `#heatFactorForHerd`; `livestock-tick.ts#thermalReserveForHerd`; `observe-alerts.ts`; `care.ts#CARE_TASK_SPECS`; `species-husbandry.ts#SPECIES_CHORES`.
- Representative findings: `entity-readiness/animals/broiler#B-F05` - thermal band authority is species-blind; `entity-readiness/animals/layer-hen#L-F07` - same defect; `entity-readiness/animals/sheep#SHP-05` - no proactive sheep heat/shear alert; `entity-readiness/animals/swine#SW-L3` - no proactive swine heat alert.
- Fix sketch: Add a species sensitivity multiplier in `heatFactorForHerd` (or pass `speciesId` into `thermalBandsForDay`) published to observation, and add per-species alerts above `intakeOnsetC` naming the enabling tool (`microclimate`, `water`, `shear_wool`, `shelter`), plus a ventilation-check chore for confined swine.
- Acceptance: At 33 C a broiler or layer intake factor is <= a beef cow's and at 36 C its mortality share is higher, while at 25 C every species is 1; a heat-wave alert appears before health loss and a sheltered or shorn animal gets none.
- Priority: P2 - understated weather risk and missing early warning.

### K16. The pre-purchase livestock guide is a dairy-only card (M2 L1; 3 findings across 3 audits)
- Root cause: `livestockGuide` is hard-coded to dairy, so feedlot, sheep and swine buyers commit cash before seeing facility capacity/CFO class, THI, housing, heat onset or the ration/forbidden components.
- Modules/files: `tools/livestock/livestock.ts#livestockGuide`; `buy_livestock` description; `registry-livestock-sales.ts#buyLivestock`.
- Representative findings: `entity-readiness/animals/feedlot-cattle#FF-F06` - no pre-purchase facility/THI/pen-condition brief; `entity-readiness/animals/sheep#SHP-08` - no pre-purchase sheep siting/heat/ration disclosure; `entity-readiness/animals/swine#SW-L2` - `get_livestock_guide` is dairy-only.
- Fix sketch: Parameterise `livestockGuide` by species and publish species facilities with capacity/`is_cfo`, today's THI from the weather authority, heat onset, `SPECIES_RATIONS` and forbidden components; keep the purchase check as enforcement.
- Acceptance: `get_livestock_guide species:sheep` returns the sheep card and a 61-head feedlot request is refused against a 60 cap before cash moves, while the dairy card is unchanged.
- Priority: P2 - agent friction and a blind compliance choice.

### K17. Animal value does not track weight, age or the cost to finish (M3; 3 findings across 3 audits)
- Root cause: Head-priced young stock mints a flat per-head price regardless of weight, the spent-hen floor makes a 12-month-late hen equal an on-time one and prices spent above prime, and swine buy-to-finish is structurally loss-making at the anchors.
- Modules/files: `animal-enterprises.ts#livestockProductLotAmounts`; `registry-livestock.ts#cullQuoteForHerd`; `livestock-ration.ts#cullPriceCurve`; `livestock-breeding.ts#defaultCullPriceCentsPerHead`; `catalog/data/animals/animals.json`; `catalog/data/products/livestock.json`.
- Representative findings: `entity-readiness/animals/beef-cow-calf#C-F04` - calf settlement is flat per head; weight above the wean gate does not price; `entity-readiness/animals/layer-hen#L-F02` - spent-hen months-late discount is inert and spent hens out-price prime hens; `entity-readiness/animals/swine#SW-M7` - buy-to-finish is structurally unprofitable at the anchors.
- Fix sketch: Price young stock from persisted weight against the wean/market curve (per head scaled by weight, or per kg) with grade on top; apply lateness after the salvage anchor without a floor above the prime quote and cap the prime quote above the spent floor; recalibrate the pork anchor or purchase price, or publish that swine economics require farrow-to-finish.
- Acceptance: A 250 kg calf pays more than a 180 kg calf and less than a 500 kg calf of the same grade while a below-wean calf is still refused; a young prime hen always quotes at least the spent price and a 520-day hen is capped; a bought finisher can at least break even at market weight.
- Priority: P2 - economically material but no state corruption.

### K18. Feed quality and ration history are not persisted for grading or hazard (M2; 2 findings across 2 audits)
- Root cause: The beef grade reads only the current bin, so one grain feeding launders a grass-only finish, and the mycotoxin hazard table keys on names that are not product ids while both hazard levels clamp health to 0.
- Modules/files: `livestock-processing.ts#beefCarcassGrade`, `#beefCarcassGradeForHerd`; `registry-livestock.ts` feed handler; `livestock-depth.ts#feedHazard`; `livestock-health.ts#feedHazardHealthFactor`; `livestock-tick.ts`; `livestock-movements.ts`.
- Representative findings: `entity-readiness/animals/feedlot-cattle#FF-F05` - grass-only grade can be laundered by one grain feeding; `entity-readiness/animals/swine#SW-M3` - the mycotoxin hazard table never matches a catalog lot.
- Fix sketch: Persist cumulative grain/grass days on the feed seam and consume it in the grade, and key the hazard table on product id or lot contamination kind with a real tolerance so medium and high differ.
- Acceptance: 170 days hay-only plus 1 day grain still grades at most select, while a moldy lot is capped and loses health gradually and a clean lot keeps factor 1.
- Priority: P2 - grade and health fidelity, no mint.

### K19. Swine herd composition and facility stage are not modeled (M3; 3 findings across 1 audit)
- Root cause: Every swine purchase stamps up to 8 sows, facility `stage` is descriptive so any herd binds any barn, and the piglet wean floor is 35% of 7 kg.
- Modules/files: `registry-livestock-sales.ts#buyLivestock` (`sowHeadForPurchase`); `catalog/data/animals/animals.json` swine facilities; `tools/registry/housing.ts`; `livestock-growth.ts#weanEligibility`.
- Representative findings: `entity-readiness/animals/swine#SW-M1` - every swine purchase stamps up to 8 sows; `entity-readiness/animals/swine#SW-M2` - facility stage is descriptive, not enforced; `entity-readiness/animals/swine#SW-M4` - piglet weaning floor is 2.45 kg, not 7 kg.
- Fix sketch: Stamp sows only for an explicit breeding purchase, gate facility binding on herd age/weight stage (or delete `stage`), and use the species wean weight directly for swine.
- Acceptance: Buying 100 finishers reports 0 sows and `breed` refuses while a breeding purchase still clamps at 8; a 7 kg weaner cannot bind a finisher barn but a 120 kg hog can; a 3 kg piglet is refused.
- Priority: P2 - hidden state and a soft gate.

### K20. The aquaculture Night ignores season and the stocking basis/residue are never settled (M2 L6; 8 findings across 1 audit)
- Root cause: Only stock and harvest check season while the Night grows and kills year-round, stale stocking dates permit off-season restock, the preview always shows +1, harvest order creation is permissive, the stocking debit is never relieved and `residueLb` is inert; the disease model is numeric only and two remediation symbols drifted.
- Modules/files: `animal-enterprises.ts#advanceAquacultureNight`, `#pondActionInSeason`, `#stockFishPond`, `#harvestFishPond`, `#sellFish`, `#createFishHarvestWorkOrder`, `#pondDiseasePressure`; `advance_aquaculture_night` tool entry.
- Representative findings: `entity-readiness/animals/fish-pond#FP-07` - season bounds gate only stocking and harvest; Night growth/mortality run year-round; `entity-readiness/animals/fish-pond#FP-05` - stocking capital is never relieved; harvest mints inventory with no ledger entry; `entity-readiness/animals/fish-pond#FP-08` - stale `stockedYearIndex` after harvest permits off-season restocking; `entity-readiness/animals/fish-pond#FP-12` - `advance_aquaculture_night` preview disagrees with the real growth rule.
- Fix sketch: Gate Night growth on the season (or document carry-over), clear stocking dates at harvest or key carry-over to `fingerlings`, compute the preview from the health/ration rule, validate stocked/ready/season before creating a harvest order, post a fish inventory asset relieved at harvest/sale with `losses` for the dead share, connect residue to a nutrient credit or disposal, and add a named disease/withdrawal or document the numeric ceiling.
- Acceptance: A late-stocked pond stops accumulating growth days after the season closes while an in-season pond still reaches 120 days; after stock + harvest + sale the stocking asset is zero and cumulative income equals revenue minus costs; a pond that dies before harvest leaves no phantom asset; an `under`-ration pond previews +0.5.
- Priority: P2 - NAV and season fidelity, no direct mint.

### K21. Advertised tool and catalog surfaces drift from their handlers (H1 M1 L11; 13 findings across 5 audits)
- Root cause: Aliases, SKUs, minimums, actions and defaults are advertised (or duplicated) without a handler or validation: `beef_feedlot` and `bees` are rejected by the schema union, the beef catalog lists a poultry ration, broiler required lists all phase SKUs, the layer 60-head starter is not enforced, sheep shear/collect/famacha/wool constants and the processor grade default disagree with the live paths, swine drops `head` silently, and two housing-cap tables are drift-checked only by convention.
- Modules/files: `tools/livestock/livestock.ts#livestockToolEntries`; `registry-livestock-sales.ts#canonicalSpeciesId`, `#buyLivestock`, `#sellLivestockProduct`; `catalog/schemas.ts#ANIMAL_IDS`; `livestock-ration.ts#SPECIES_RATIONS`, `#evaluateRation`; `registry-livestock.ts#SHEEP_ACTION_ALIASES`, `#DAILY_COLLECT_PRODUCTS`; `livestock-husbandry.ts#fleeceConditionGrade`; `livestock-processing.ts#processorDeliveryAcceptance`; `livestock-constants.ts#divergentHerdCapacitySpecies`.
- Representative findings: `entity-readiness/animals/feedlot-cattle#FF-F01` - advertised `beef_feedlot` alias is rejected by the buy schema and canonicalizer; `entity-readiness/animals/layer-hen#L-F03` - advertised 60-head starter is not a purchase minimum; `entity-readiness/animals/sheep#SHP-16` - `manage_livestock action=shear` is dead; `entity-readiness/animals/sheep#SHP-17` - `collect product:wool` can only yield zero.
- Fix sketch: Add missing aliases to `SPECIES_ID_ALIASES` and the schema union (or delete the advertised branch), validate catalog feed entries against `SPECIES_RATIONS`, resolve the broiler phase from age 0 when absent, enforce `layer: 60` or remove `starter_head`, route or reject the dead sheep aliases, derive one wool constant and treat a never-shorn healthy clip as A, require `carcassGrade`, echo an ignored `head`, and call the housing-cap drift detector from the catalog check.
- Acceptance: `buy_livestock {species:'beef_feedlot'}` creates a feedlot herd and `bees` returns `USE_APIARY_TOOL`; `head: 59` layers returns `BATCH_BELOW_MINIMUM`; `evaluateRation('broiler', ['broiler-starter'])` is complete at age 0; collecting wool redirects to `shear_wool`; an injected housing-cap mismatch fails the check.
- Priority: P1 - a High advertised capability is dead; the rest is contract drift.

### K22. No fixed-seed reference lens proves repeatability or economics for four entities (L4; 4 findings across 4 audits)
- Root cause: `docs/reference/scripted-year-baseline.json` has no dairy, sheep, swine or guardian-dog lens, so careful-vs-neglect deltas for these entities are unproven.
- Modules/files: `docs/reference/scripted-year-baseline.json`; reference harness.
- Representative findings: `entity-readiness/animals/dairy-cow#DC-16` - no dairy fixed-seed reference; `entity-readiness/animals/sheep#SHP-23` - no sheep-specific 365-day reference; `entity-readiness/animals/swine#SW-L6` - no swine-specific fixed-seed reference; `entity-readiness/animals/guardian-dog#GD-09` - no fixed-seed paired proof of the deterrence magnitude.
- Fix sketch: Add careful-vs-neglect lenses per entity (dairy milk/quality, sheep wool+lamb+copper, swine farrow/finish, guardian zero-dog vs 1-4-dog) and publish NAV deltas.
- Acceptance: Each entity publishes a delta from a fixed seed; the no-op seed is unchanged.
- Priority: P2 - evidence gap only.

## Cross-cutting root causes
- One aggregate herd object with no cohort/parity/weight seam - K2, K5, K6, K7, K19.
- Duplicated or unwritten authorities for the same state (price, quality, withdrawal, bloom, thermal) - K8, K9, K13, K14, K15, K18, K21.
- Persisted state with no consumer or an unreachable branch - K1, K5, K14, K20, K22.
- Outlet and settlement paths disagree for the same asset - K3, K4, K10, K11, K17.
- Labour and ledger side-effects missing on tool paths - K8, K12, K14, K20.

## Backlog overlap hints
- Herd lifecycle, offspring cohorts and breeding - likely overlaps CORE_BACKLOG modules: livestock-husbandry, livestock-health, housing-grazing.
- Reportable disease and quarantine - likely overlaps CORE_BACKLOG modules: livestock-health, compliance-system.
- Carcass settlement and processing outlets - likely overlaps CORE_BACKLOG modules: markets, market-system, value-added-processing.
- Dairy milk, SCC and cold chain - likely overlaps CORE_BACKLOG modules: livestock-husbandry, storage-logistics.
- Copper/mineral toxicity and withdrawal - likely overlaps CORE_BACKLOG modules: livestock-health, compliance-system.
- Apiary bloom, contracts and colony state - likely overlaps CORE_BACKLOG modules: livestock-husbandry, market-system, observe.
- Fish pond season, capital and residue - likely overlaps CORE_BACKLOG modules: water-rights, infrastructure-assets, scoring.
- Tool/catalog surface drift and the pre-purchase guide - likely overlaps CORE_BACKLOG modules: observe, markets.
- Fixed-seed reference lenses - likely overlaps CORE_BACKLOG modules: scoring.

## Context notes
- Richest audits: sheep (22 findings, 2 High), honey-bees (16, 1 High), dairy-cow (15, 2 High), swine (14, 1 High).
- Every audit states runtime was not re-probed; all findings are source-verified against the current tree. Magnitudes (2.2x milk price, 61% carcass gap, 0.7 kg broiler jump) are arithmetic from source, not observed runs.
- Sheep summary says 2 High, 5 Medium, 14 Low, but the file contains 15 Low sections; the digest follows the listed sections (22 findings), so totals above are C1 H16 M43 L57.
- Dairy has no DC-12 section (numbering gap); DC-01 and DC-02 preserve prior caveat ids.
- Stale premises corrected by the audits: poultry "no natural HPAI draw" (a draw exists under realism_v1), layer "60 is not a catalog field" (`starter_head` exists), layer market weight 1.8 kg (source 2.0), guardian registration via `installPredatorControl` (live path is `assign_guardian`), guardian "no housing cap" (cap exists, 4).
- Owner decisions: offspring cohort seam scope (K2), reportable-order clearing policy (K3), manure sale outlet vs application-only (K11), deposit basis for pollination contracts (K14), species heat multipliers (K15), dairy dry-off window (K9), swine farrow-to-finish economics (K17).
