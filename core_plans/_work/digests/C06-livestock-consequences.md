# Digest C06 - livestock-consequences
Scope: 10 audits (consequences/animals). Severity totals: C0 H3 M32 L47 I0.
Audits digested: 01-beef-cow-calf, 02-feedlot-cattle, 03-dairy-cow-and-milk, 04-layer-hens-and-eggs, 05-broilers, 06-sheep, 07-swine, 08-guardian-dogs, 09-honey-bees, 10-fish-pond

## Clusters
### K1. Poultry herd stamps collapse per-cohort state (H1 M1 L3; 5 findings across 1 audit)
- Root cause: Age, weight and batch head live on different objects with no reconciliation: `placeChicks` overwrites the herd's `daysSinceBirth`/`avgWeightKg`, nightly mortality never apportions `poultryCycle.batches[].birdCount`, and terminal/phase readouts are stale or impossible.
- Modules/files: `poultry.ts#placeChicks`, `#advanceLayerProgramNight`, `#poultryAlerts`; `species-husbandry.ts`; `livestock-value.ts#withUpdatedBatchCounts`; `livestock-tick-helpers.ts#settleMortality`; `livestock-sale-gate.ts`.
- Representative findings: `consequences/animals/05-broilers#H1` - placeChicks resets the whole herd's age and weight; `consequences/animals/05-broilers#M5` - batch birdCount never reconciled with herd head; `consequences/animals/05-broilers#L7` - finished broiler batch has no next action and is told to molt; `consequences/animals/05-broilers#B-03` - phase boundary reports 0 days while returning the old phase.
- Fix sketch: Make `PoultryBatchState` placement stamps authoritative, derive herd age/weight from the oldest live cohort and never lower `avgHeadWeightKg`; apportion head into batches on every persisted loss; give `finish` broilers a processing action and alert; make the phase boundary inclusive; add `enablingTool` to every poultry alert.
- Acceptance: Buying 600 broilers, aging 45 days and placing 200 chicks keeps herd age >= 45 and mean weight >= the old mean with no `IMMATURE_BATCH`; batch counts sum to herd head after a 10% mortality night; an empty-herd placement still stamps day 0 at 0.04 kg.
- Priority: P0 - a High state-collapse bug misprices sale gates, grades and the tick's start weight.

### K2. Brooder chore sets a temperature the discipline grades as cold (H1 M1; 2 findings across 1 audit)
- Root cause: `check_brooder` writes `max(20, 33 - min(10, ageDays))` while `assessBrooder` targets `max(24, 33 - floor(age/7)*3)` and flags cold below target-3; the expiry pass clears only `speciesDetail.brooderTempC`, leaving the top-level field `herdDiscipline` actually reads.
- Modules/files: `species-husbandry.ts#performSpeciesChore`, `#advanceSpeciesChoresNight`; `livestock-ration.ts#assessBrooder`; `livestock-husbandry.ts#herdDiscipline`.
- Representative findings: `consequences/animals/05-broilers#H2` - brooder chore sets a cold temperature, killing 2% of the flock per night on days 4-20; `consequences/animals/05-broilers#M3` - brooder expiry clears only the speciesDetail copy.
- Fix sketch: Expose one `brooderTargetC(ageDays)` from `assessBrooder` and have the chore set exactly that (or target +/-2), grant the chore's health only on `BROODER_OK`, and clear both brooder fields on expiry or keep a single authority.
- Acceptance: Day-4 `check_brooder` lands within 2 C of target and the next Night reports no `BROODER_COLD`; day 8 after a day-0 check leaves neither field and no penalty.
- Priority: P0 - 2% head loss per night compounds from a High.

### K3. Guardian assignment prerequisites are unrecoverable (H1 M1 L1; 3 findings across 1 audit)
- Root cause: A working dog's yard security, walk credit and water freshness depend on state the buy/walk paths cannot establish: range dogs start `secured:false`, `repair_yard` refuses without confined housing, walk credit is stamped only when a predation seam already exists, and one stale code hides all three.
- Modules/files: `registry-livestock-sales.ts#buyLivestock`; `species-husbandry.ts#performSpeciesChore`, `#guardianWalkReduction`; `predation.ts#assignGuardian`.
- Representative findings: `consequences/animals/08-guardian-dogs#GD-01` - range-housed guardian permanently unprotectable; `consequences/animals/08-guardian-dogs#GD-04` - walked dog without its own predation seam earns no credit; `consequences/animals/08-guardian-dogs#GD-06` - `GUARDIAN_WALK_STALE` hides yard/water prerequisites.
- Fix sketch: Decide at buy time (reject a range dog without structure or initialize `yardSiting.secured` and price fencing), create the predation seam at purchase/walk, return distinct yard/water/walk codes, and add water freshness to the yard alert with `enablingTool`.
- Acceptance: Buy a range dog, repair, water, walk, assign -> `ok:true` with non-zero reduction; stale water refuses with a water-specific code; a genuinely stale walk still returns `GUARDIAN_WALK_STALE`.
- Priority: P0 - the purchase is dead capital with no in-tool recovery.

### K4. Disposal compounding runs despite an opt-in contract (M4; 4 findings across 4 audits)
- Root cause: `enableDisposalCompounding` is declared but read nowhere in `src`; `disposalCompoundingNight` calls `advanceDisposalCompounding` unconditionally, so every animal audit inherits the same dead-flag behaviour.
- Modules/files: `finance/lifecycle-night.ts#disposalCompoundingNight`; `livestock-husbandry.ts#advanceDisposalCompounding`; flag at `livestock-husbandry.ts:54`.
- Representative findings: `consequences/animals/01-beef-cow-calf#M-01` - disposal compounding runs unconditionally; `consequences/animals/02-feedlot-cattle#M-02`; `consequences/animals/03-dairy-cow-and-milk#M-02`; `consequences/animals/04-layer-hens-and-eggs#M-03` - same defect.
- Fix sketch: Guard the call on `state.extendedSystems?.enableDisposalCompounding === true` while keeping the preview, or delete the dead flag and correct `lat.md/livestock-systems.md`; one owner should apply it once.
- Acceptance: Flag unset with a stale carcass -> no `fines` entry and a positive preview; flag set -> exactly one keyed `fines` entry and a Night re-run posts nothing.
- Priority: P1 - shared engine contract; a doc/code decision is needed before patching.

### K5. Multi-carcass compounding prices every death from the newest death (M4; 4 findings across 4 audits)
- Root cause: `staleDisposalClock` takes `Math.max(...outstandingOrdinals)` for lateness while `advanceDisposalCompounding` settles every outstanding key, so the oldest carcass's geometric charge is permanently understated.
- Modules/files: `livestock-husbandry.ts#staleDisposalClock`; `#advanceDisposalCompounding`; `#disposalCompoundingPreview`.
- Representative findings: `consequences/animals/01-beef-cow-calf#M-02`; `consequences/animals/02-feedlot-cattle#M-03`; `consequences/animals/03-dairy-cow-and-milk#M-03`; `consequences/animals/04-layer-hens-and-eggs#M-04`.
- Fix sketch: Compute `daysLate` per outstanding ordinal and post one capped charge per death key (or at minimum price the set from the oldest death); publish a per-death preview.
- Acceptance: Deaths 90 days apart -> charge reflects the oldest death, each key settles once, per-charge cap respected; a single death prices identically to today.
- Priority: P1 - money is permanently lost from the ledger, but only after multiple carcasses.

### K6. Species care and pen-hygiene seams are fragmented and species-gated (M4; 4 findings across 3 audits)
- Root cause: Pen condition, litter and ammonia have several authorities: `advancePredationNight` decays bedding only for predation-registered herds, ammonia reads `predation.beddingConditionPct` while `manage_litter` writes `speciesDetail.litterConditionPct`, pen-cleaning due tracking is feedlot-only, and swine has no detail kind so even universal chores are rejected.
- Modules/files: `livestock-husbandry.ts#penConditionGainFactor`, `#ammoniaPpmForHerd`; `predation.ts#advancePredationNight`, `#registerPredation`; `species-husbandry.ts#detailKindFor`, `#performSpeciesChore`; `care.ts#penCleaningDueDays`.
- Representative findings: `consequences/animals/02-feedlot-cattle#M-01` - pen condition/ammonia only decay for predation-registered herds; `consequences/animals/05-broilers#M4` - two independent litter authorities; `consequences/animals/07-swine#F-SW-01` - swine rejected from `mortality_pickup`; `consequences/animals/07-swine#F-SW-05` - swine pen cleaning not tracked.
- Fix sketch: Derive pen condition from persisted manure load and cleaning age in the livestock tick with one litter authority; generalize `penCleaningDueDays` to confined species; add a swine detail kind and let `speciesChoreAlerts` publish swine rows. The prior feedlot F-02 (pen-cleaning alert ignores manure load) remains open under this defect.
- Acceptance: An unregistered feedlot pen mucked on schedule keeps gain 1 and no ammonia notice, while 14 un-mucked days penalize it; a swine pen older than 7 days gets `pen_cleaning_due`; swine `mortality_pickup` posts and pairs the death.
- Priority: P1 - the consequence exists but the schedule and observation do not.

### K7. Pond capital and structure condition are disconnected from production (M3 L2; 5 findings across 1 audit)
- Root cause: Structure wear is charged per Night without a production gate, the stocking/feed basis is capitalised but never relieved, and pond capital is posted to `equipment` while NAV prices a structure.
- Modules/files: `animal-enterprises.ts#advanceAquacultureNight`, `#stockFishPond`, `#harvestFishPond`, `#sellFish`; `scoring.ts`; `tools/registry/crop-animal-expansion.ts#sell_fish`.
- Representative findings: `consequences/animals/10-fish-pond#F4` - structure wear exhausts the capital basis in one grow-out; `consequences/animals/10-fish-pond#FISH-N1` - condition never gates production; `consequences/animals/10-fish-pond#NEW-01` - stocking basis never relieved; `consequences/animals/10-fish-pond#F7` - feed basis both capitalised and expensed.
- Fix sketch: Scale wear by acres or depreciate it, derive an integrity factor/harvest gate from condition, move the remaining basis `livestock` -> `inventory` at harvest and write the dead share to `losses`, split feed expense, and post pond capital to the structure asset account (`FISH-N2`).
- Acceptance: A healthy 120-day cycle keeps positive condition without repair; a zero-condition pond is refused or penalized; harvest relieves the basis with NAV unchanged at cost and no double relief on retry.
- Priority: P1 - NAV and cost of goods are wrong every cycle; wear magnitudes are arithmetic from code, not runtime-observed.

### K8. Guardian lifecycle bookkeeping is unreconciled (M3 L2; 5 findings across 1 audit)
- Root cause: Bite liability readout and poster use different triggers, dead ids consume the assignment cap, working dogs can be sold as live head, predation is per herd only, and legacy `guardian_dog` controls remain accepted while the risk view filters them out.
- Modules/files: `wellbeing-system.ts#guardianDogBiteProbability`, `#postGuardianDogLiability`; `predation.ts#assignGuardian`, `#predationRisk`; `registry-livestock.ts#sellLivestock`; `invariants-livestock.ts#PREDATOR_CONTROL_IDS`.
- Representative findings: `consequences/animals/08-guardian-dogs#GD-02` - bite liability readout and Night poster use different triggers; `consequences/animals/08-guardian-dogs#GD-03` - dead guardian ids consume the assignment cap; `consequences/animals/08-guardian-dogs#GD-05` - working dog sellable as live head; `consequences/animals/08-guardian-dogs#GD-08` - legacy control entries inert but accepted.
- Fix sketch: Persist a seeded bite event from `guardianDogBiteProbability` and post from it with a once-key; prune dead guardian ids before the cap check (optionally add unassign); refuse guardian live sale with a coded error and disposal path (or document it lawful plus unassign); migrate legacy controls; model premises pressure or document the scope decision (`GD-07`).
- Acceptance: A high-disposition handling day posts exactly one liability equal to the readout and is idempotent; four dead dogs then a new live dog assigns while five live ids still fail; selling a guardian is refused; a persisted legacy control shows zero efficacy and is labelled inert.
- Priority: P1 - the cap bug blocks protection and the liability surfaces disagree.

### K9. Apiary truth is inconsistent between engine, observation and incident seam (M1 L4; 5 findings across 1 audit)
- Root cause: Drift exposure has two authorities, starvation stops costing health after grace, siting never rejects, queenless colonies still count as pollinating hives, and `HERD_INCIDENT_SPECIES` excludes bees so a fire or spill has no colony or honey-lot consequence.
- Modules/files: `bees.ts#beeDriftExposureFactor`, `#effectiveHives`; `apiary-quality.ts#driftExposureForPlacement`, `#assessHiveSiting`; `bees-winter-storage.ts#settleApiaryWinterAndStorage`; `species-husbandry.ts#HERD_INCIDENT_SPECIES`.
- Representative findings: `consequences/animals/09-honey-bees#HB-02` - two divergent drift authorities; `consequences/animals/09-honey-bees#HB-03` - starvation stops costing health after grace; `consequences/animals/09-honey-bees#HB-04` - siting never rejects; `consequences/animals/09-honey-bees#HB-06` - no apiary fire/spill consequence.
- Fix sketch: Make the engine drift function authoritative for the observation (or label it a coarse band), continue a reduced starvation debit after grace, return `allowed:false` for hazardous siting (or drop `allowed`), weight `effectiveHives` by queen status (`HB-05`), and add an apiary incident path writing colony and honey-lot loss with paid cleanup (or document the omission).
- Acceptance: Observation and engine report the same drift class for identical inputs; a starved colony keeps losing health until fed; a stock-route siting without a plan is refused with a move/plan tool; a queenless colony counts 0; an apiary fire reduces colony health and honey grade with a cleanup action.
- Priority: P1 - observation can contradict the priced consequence; the rest is fidelity.

### K10. Dairy milk safety and quality state are under-modelled (M1 L3; 4 findings across 1 audit)
- Root cause: The HPAI hold adds `milkHoldDays` as ticks, SCC decays without a paid course and resets at calving, per-cow SCC is overwritten with the herd value at collection, and `tank_check` has no persisted hygiene consumer.
- Modules/files: `livestock-reportable.ts#dairyHpaiMilkHoldTicks`, `#applyDairyHpaiMilkHold`; `calibrated-livestock.ts`; `livestock-tick.ts`; `registry-livestock.ts`; `care.ts#CARE_TASK_SPECS`.
- Representative findings: `consequences/animals/03-dairy-cow-and-milk#M-01` - HPAI milk hold uses days as ticks (3.5 days not 14); `consequences/animals/03-dairy-cow-and-milk#L-01` - SCC decays for free and resets at calving; `consequences/animals/03-dairy-cow-and-milk#L-02` - no bulk-tank hygiene state; `consequences/animals/03-dairy-cow-and-milk#L-04` - per-cow SCC overwritten at collection.
- Fix sketch: Multiply by `TICKS_PER_DAY` (or rename the calibrated field to ticks), gate SCC decay on a completed paid course and carry unresolved cases through calving, add a bounded tank-hygiene stamp consumed by grade/spoilage, and keep per-cow SCC with the uplift only at lot settlement.
- Acceptance: `report_disease high_path_ai` starts `remainingTicks` at 56 and refuses collection through day 14; untreated 400k SCC does not return to premium; skipped tank washes haircut the lot; two cows at 100 and 400 keep distinct rows.
- Priority: P1 - the hold shortening is a concrete quarantine defect; the rest is quality-state fidelity.

### K11. Grade-C fish lots are neither alerted nor saleable (M2; 2 findings across 1 audit)
- Root cause: The refusal readout gates on `lotConsumptionBlock` while the sale path uses `fishLotConsumptionBlock`, and no outlet accepts grade-C fish, so a harvested C lot sits in NAV forever.
- Modules/files: `observe-alerts.ts#fishOutletRefusalAlerts`; `animal-enterprises.ts#fishLotConsumptionBlock`, `#sellFish`; `food-safety.ts#UNSOUND_LOT_GRADES`.
- Representative findings: `consequences/animals/10-fish-pond#F2` - refusal readout omits harvested grade-C lots; `consequences/animals/10-fish-pond#F3` - grade-C lots have no lawful outlet.
- Fix sketch: Call `fishLotConsumptionBlock(lot, clock)` in the lot loop and add a fish processing/waste outlet consuming C/dead lots at the C multiplier (or refuse C harvest until health recovers), posting a discounted settlement and removing the lot.
- Acceptance: A grade-C lot raises a high-severity `UNSOUND_LOT` alert; a C lot exits at 0.85x and leaves inventory; a caller cannot relabel it to A at `sell_fish`.
- Priority: P1 - a real NAV/asset dead-end with a small fix.

### K12. Egg quality ignores persisted temperature and age (M2 L2; 4 findings across 1 audit)
- Root cause: Floor-egg aging uses a fixed 20 C instead of the persisted coop temperature, no egg-lot writer stamps `holdingTempC` so the warm cold-chain branch is unreachable, shell quality never decays with age, and `eggChoreGrade` is module-private despite being the settled grade authority.
- Modules/files: `species-husbandry.ts#floorEggNightPatch`, `#advanceSpeciesChoresNight`, `#eggChoreGrade`; `poultry.ts#floorEggDegradationFor`, `#layerLayMultiplier`.
- Representative findings: `consequences/animals/04-layer-hens-and-eggs#M-01` - floor-egg aging ignores coop temperature; `consequences/animals/04-layer-hens-and-eggs#M-02` - warm cold-chain branch unreachable; `consequences/animals/04-layer-hens-and-eggs#L-01` - no age-driven shell decay; `consequences/animals/04-layer-hens-and-eggs#L-02` - eggChoreGrade module-private.
- Fix sketch: Pass the persisted brooder/coop temperature, stamp `holdingTempC` at egg-lot creation (or treat unknown as unknown and step down), decay shell quality on the published age curve with molt recovery, and export the grade function or document its public entry.
- Acceptance: 34 C floor eggs degrade strictly faster than 20 C; a 20 C lot steps to B with `EGG_COLD_CHAIN` while 5 C stays A; a 400-day flock shells below a fresh one.
- Priority: P1 - the warm-storage branch is dead code that overstates egg value.

### K13. Sale and grade truth is computed from a narrow or wrong slice of state (M1 L7; 8 findings across 4 audits)
- Root cause: The carcass grade omits withdrawal/clinical/welfare truth, `processing` is not an unsound grade, FCR bands are unreachable, live/cull/auction outlets skip the late-sale haircut, the swine market-weight guard silently disables a demerit, product-sale head removal is not bound to lot lineage, and processor acceptance echoes a caller grade.
- Modules/files: `livestock-processing.ts#swineCarcassGrade`, `#meatChickenGrade`, `#processorDeliveryAcceptance`; `food-safety.ts#UNSOUND_LOT_GRADES`; `livestock-sale-gate.ts#livestockSaleGate`; `registry-livestock-sales.ts#sellLivestockProduct`.
- Representative findings: `consequences/animals/02-feedlot-cattle#L-01` - `processing` grade not treated as unsound; `consequences/animals/05-broilers#B-02` - meat-chicken FCR bands unreachable; `consequences/animals/07-swine#F-SW-02` - pork grade ignores withdrawal/clinical/welfare; `consequences/animals/01-beef-cow-calf#L-05` - product-sale head removal not bound to lot lineage.
- Fix sketch: Fold persisted withdrawal/clinical/welfare into shared grade helpers, add `processing` to `UNSOUND_LOT_GRADES` (or zero-value disposal), measure realised FCR from consumed feed and gain, compute and publish `lateSaleFeedWaste` on live/cull/auction outlets, treat a missing market weight as a configuration error (`F-SW-04`), resolve sale head from `sourceHerdId`, and remove the caller `carcassGrade` input (`B-01`, `F-SW-03`).
- Acceptance: A withdrawn herd grades `processing` and is refused; a `processing` lot cannot mint cash at 0.95x; a 300-day live sale reports a late-sale discount while a 50-day sale is unchanged; two herds with a lot from herd B remove head from B; passing `carcassGrade:'A'` cannot change a C herd's grade.
- Priority: P1 - several paths can mint cash from condemned or stale truth; the rest is pricing fidelity.

### K14. Hatchery egg cost is capitalised on `livestock` but never carried into herd value or relieved (M1; 1 finding across 1 audit)
- Root cause: `poultry.ts#pay` debits `livestock` for incubator eggs, `placeChicks` raises head with no ledger entry or `valueCents`, and `computeNav` values livestock from `herd.valueCents`, so the asset is dangling while cash is gone.
- Modules/files: `poultry.ts#pay`, `#setIncubatorEggs`, `#placeChicks`; `scoring.ts#computeNav`.
- Representative findings: `consequences/animals/05-broilers#M6` - hatchery egg cost capitalised but never carried into herd value.
- Fix sketch: On placement credit the accumulated hatchery cost into `herd.valueCents` with a per-batch basis relieved at removal, or expense the egg cost at set time so no asset remains.
- Acceptance: Set, hatch and place -> `valueCents` rises by the capitalised cost and the later sale's gain is measured against it; a failed hatch leaves no herd value and expenses the cost exactly once.
- Priority: P1 - NAV drops by the cash cost and never recognises the asset.

### K15. Hive resale launders taint, residue, queen and standing truth (M1; 1 finding across 1 audit)
- Root cause: `sellHiveColony` refuses only zero population and distress, then pays raw `valueCents`; the disposal grade is returned but not priced, and there is no residue, withdrawal or buyer-standing check.
- Modules/files: `bees.ts#sellHiveColony`; `apiary-quality.ts#colonyDisposalGrade`.
- Representative findings: `consequences/animals/09-honey-bees#HB-01` - hive resale bypasses honey grade, taint, residue, queen, standing and withdrawal.
- Fix sketch: Price by `colonyDisposalGrade`, refuse residue-violating colonies to `disposeColony`, refuse active honey withdrawal or suspended standing, and keep the high-water id and contract refusal.
- Acceptance: An A colony sells at `valueCents` and a C colony at 0.72x; a residue colony is refused with `dispose_colony`; a distressed colony still returns `COLONY_DISTRESSED` and a reserved one `CONTRACT_REVIEW_REQUIRED`.
- Priority: P1 - a premium-laundering exit that contradicts documented gating.

### K16. Wool lots lack storage quality, taint input and a single price basis (M1 L2; 3 findings across 1 audit)
- Root cause: `applyWoolClip` stamps no `storageQuality` and there is no Night wool-aging pass, moisture taint is hard-coded `false`, and the book-value price is a literal duplicated by the catalog row.
- Modules/files: `livestock-husbandry.ts#applyWoolClip`, `#fleeceConditionGrade`; `animal-enterprises.ts#woolGradeForHerd`, `#WOOL_CENTS_PER_LB`.
- Representative findings: `consequences/animals/06-sheep#F-02` - wool lots have no storage quality or re-grade; `consequences/animals/06-sheep#F-03` - moisture taint hard-coded off; `consequences/animals/06-sheep#F-04` - wool price basis is a provisional constant duplicated by the catalog.
- Fix sketch: Stamp `storageQuality` and add a Night grade step-down from persisted condition, derive the moisture flag from recent precipitation plus pen wetness, and bind book value to the catalog provisional register through one reader.
- Acceptance: A damp B clip steps to C and its multiplier drops; a wet-fleece flock grades at most B; a catalog override changes both book value and settled price.
- Priority: P1 - a stored clip keeps its shearing-day grade forever; the incident seam also misses wool stores.

### K17. Copper poisoning moves herd value without a ledger write-off and doses from the wrong quantity (M1 L1; 2 findings across 1 audit)
- Root cause: `applyCopperPoisoning` reduces `herd.head` and `valueCents` directly while `mineralsFollowup` posts only the vet expense, and the nightly dose uses the whole mineral reserve rather than the copper-bearing lot consumed.
- Modules/files: `livestock-nutrition.ts#applyCopperPoisoning`, `#applyNightlyCopperDose`; `registry-livestock-followups.ts#mineralsFollowup`; `livestock.ts#livestockWriteOffEntries`.
- Representative findings: `consequences/animals/06-sheep#F-01` - copper deaths remove head/value without a livestock write-off; `consequences/animals/06-sheep#F-05` - nightly copper dose uses the whole mineral reserve.
- Fix sketch: Compute the removed value and post `livestockWriteOffEntries` in the same balanced entry as the vet cost, and carry the consumed copper lot quantity on the dose state for severity.
- Acceptance: A 2 kg mineral-mix dose drops the `livestock` ledger balance by exactly the herd value drop and the entry balances; a 10 kg copper-free reserve plus 0.5 kg copper lot computes severity from 0.5 kg.
- Priority: P1 - silent ledger/asset divergence.

### K18. Nutrition state is not surfaced or gated on actual intake (L5; 5 findings across 4 audits)
- Root cause: `herdHasTickReserves` tests only feed reserve and water (not pasture intake), and per-head hunger/thirst tiers are computed but never merged into herd observations or alerts.
- Modules/files: `livestock-tick.ts#herdHasTickReserves`; `livestock-reserves.ts#herdDetailNutritionStatus`, `#nutritionShareAlerts`.
- Representative findings: `consequences/animals/01-beef-cow-calf#L-01` - herdHasTickReserves ignores pasture; `consequences/animals/01-beef-cow-calf#L-02` - per-head hunger/thirst tiers never surfaced; `consequences/animals/03-dairy-cow-and-milk#L-05`; `consequences/animals/04-layer-hens-and-eggs#L-06`.
- Fix sketch: Gate the care penalty on resolved `feedSufficiency < 1` or include pasture intake, call `herdDetailNutritionStatus` from the herd observation, and merge `nutritionShareAlerts` into observation alerts (also `02-feedlot-cattle#L-03`).
- Acceptance: Adequate pasture with an empty reserve -> no care penalty while no pasture and no reserve still penalizes; a starving herd publishes `worstHunger` with ids and a `manage_livestock` enabling tool, and a fed herd publishes none.
- Priority: P2 - fidelity and early warning, no direct cash mint.

### K19. Shared-water contact factor is unreachable (L4; 4 findings across 4 audits)
- Root cause: `advanceHerdDisease` is called without `sharedWater`, so `withinHerdContactFactor` always behaves as if water were shared.
- Modules/files: `livestock-disease.ts#withinHerdContactFactor`; `livestock-tick.ts#advanceHerdTick` call site.
- Representative findings: `consequences/animals/01-beef-cow-calf#L-03`; `consequences/animals/02-feedlot-cattle#L-02`; `consequences/animals/03-dairy-cow-and-milk#L-06`; `consequences/animals/04-layer-hens-and-eggs#L-05`.
- Fix sketch: Pass a trough-layout-derived flag or delete the dead parameter.
- Acceptance: Separate troughs -> 0.75 factor; shared trough -> unchanged from today.
- Priority: P2 - no extra charge, only spread accuracy.

### K20. Donation omits the herd withdrawal probe (L4; 4 findings across 4 audits)
- Root cause: The `donate` product branch calls `lotConsumptionBlock` without `withdrawalActive`, so a lot from a herd under withdrawal can be donated.
- Modules/files: `tools/registry/community.ts` donate branch; `food-safety.ts#lotConsumptionBlock`.
- Representative findings: `consequences/animals/01-beef-cow-calf#L-04`; `consequences/animals/02-feedlot-cattle#L-04`; `consequences/animals/03-dairy-cow-and-milk#L-03`; `consequences/animals/04-layer-hens-and-eggs#L-04`.
- Fix sketch: Resolve `matchingWithdrawalActive(...)` or the lot withdrawal probe and pass it as `withdrawalActive`.
- Acceptance: A withdrawn lot is refused with `RESIDUE_HOLD_ACTIVE`; a clean lot donates as today.
- Priority: P2 - no cash mint, but residue compliance is bypassed.

### K21. Deprecated `allocateSequentialShares` alias remains the documented name (L3; 3 findings across 3 audits)
- Root cause: The live allocator is `allocateProportionalShares`, but the deprecated alias is still exported and used by prompt/design text.
- Modules/files: `livestock-reserves.ts` alias export; design text references.
- Representative findings: `consequences/animals/01-beef-cow-calf#L-06`; `consequences/animals/04-layer-hens-and-eggs#L-03`; `consequences/animals/05-broilers#B-04`.
- Fix sketch: Update references to the canonical name and keep the alias only for compatibility.
- Acceptance: A shortfall shares the same coverage fraction across heads; an old import still gets the proportional result, never id-ordered.
- Priority: P2 - documentation drift only.

### K22. Pond status and lifecycle bookkeeping misreport persisted state (L4; 4 findings across 1 audit)
- Root cause: Status reports water demand as delivered while the persisted delivered/shortage fields are unpublished, harvest leaves stocking stamps that weaken the season gate, the mass-mortality marker has no consumer, and worker-gated pond actions never deduct labour or wages.
- Modules/files: `animal-enterprises.ts#fishPondStatus`, `#harvestFishPond`, `#pondActionInSeason`, `#aerateFishPond`, `#treatFishPond`, `#careForFishPond`.
- Representative findings: `consequences/animals/10-fish-pond#F5` - status reports demand as delivered; `consequences/animals/10-fish-pond#F6` - harvest leaves stocking stamps; `consequences/animals/10-fish-pond#F9` - mass-mortality marker has no consumer; `consequences/animals/10-fish-pond#F8` - worker-gated actions consume no labour.
- Fix sketch: Publish `waterDeliveredLToday` and `waterShortagePct` with demand separate, clear stocking stamps at harvest (or key carry-over to `fingerlings`), consume the mortality marker in a harvest/sale guard or status, and deduct worker hours or post wages for the three actions.
- Acceptance: In a shortage `waterLToday` equals delivered litres; a fresh pre-season restock is refused `OUT_OF_SEASON`; a mass-mortality pond is refused until treated; aeration reduces that worker's available hours.
- Priority: P2 - misleading observation and unpriced labour, no direct cash mint.

## Cross-cutting root causes
- Herd-level scalar vs per-animal/per-batch truth - K1, K10, K12, K14, K18.
- Dead flags, duplicated authorities or unreachable branches - K4, K5, K6, K9, K12, K13, K14, K16, K19, K21.
- The predation seam is a hidden prerequisite - K3, K6, K8.
- Persisted state is never published or consumed - K7, K10, K18, K22.
- Asset/ledger divergence on tool paths - K7, K14, K17.
- Sale exits bypass state truth - K8, K13, K15.

## Backlog overlap hints
- Carcass disposal, fines and settlement - likely overlaps CORE_BACKLOG modules: livestock-husbandry, finance.
- Pen hygiene, litter and ammonia - likely overlaps CORE_BACKLOG modules: manure-management, livestock-husbandry, housing-grazing.
- Guardian dogs and predation - likely overlaps CORE_BACKLOG modules: predation, livestock-husbandry, markets.
- Poultry, eggs and hatchery - likely overlaps CORE_BACKLOG modules: livestock-husbandry, storage-logistics.
- Dairy milk and cold chain - likely overlaps CORE_BACKLOG modules: livestock-health, storage-logistics.
- Product lots (wool, honey, eggs, fish) and outlets - likely overlaps CORE_BACKLOG modules: storage-logistics, markets, market-system, value-added-processing.
- Pond structures and capital - likely overlaps CORE_BACKLOG modules: infrastructure-assets, scoring, water-rights.
- Observation surfacing (nutrition tiers, pond status, drift) - likely overlaps CORE_BACKLOG modules: observe.
- Residue/withdrawal compliance - likely overlaps CORE_BACKLOG modules: compliance-system.

## Context notes
- Richest audits: 05-broilers (13 findings, 2 High), 10-fish-pond (11), 04-layer-hens-and-eggs (10), 08-guardian-dogs (8, 1 High).
- Every audit states runtime was not re-probed; all findings are source-verified against the current tree. Magnitudes (2% head loss, wear points, SCC decay) are arithmetic from code, not observed runs.
- Resolved claims: beef NEW-01 (disposal fine now accrues), sheep NEW-01 (single wool clip authority), fish F1 (lien guard at the tool; engine `sellFish` still unguarded), guardian NEW-02 partially resolved (distinct not-live/unhealthy codes only).
- Audit inconsistencies: feedlot prior F-02 (pen-cleaning alert ignores manure load) is declared still open but excluded from this run's severity counts; fish F4's unit was corrected to 40,000c per pond, not per acre.
- Owner decisions: disposal compounding opt-in vs baseline (4 audits), range guardian dog purchase policy, wool/honey storage modelling scope, pond condition as production gate vs NAV-only.
