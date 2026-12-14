# Core plan 02 - Livestock, husbandry, health and manure/waste

> **Bundle:** digests C05 (10 animal entities), C06 (10 animal consequence audits), C10 (6 manure/waste entities) - 26 audits.
> **Evidence:** 706 findings - C1 H24 M87 L119. Source-verified; runtime never re-probed.
> **Read with:** `core_proposals/04-livestock-wildlife.md`, `core_proposals/05-infrastructure-power-automation.md` (manure), plans 03 (pests) and 13 (environment).
> **CORE_BACKLOG modules in scope:** livestock-husbandry, livestock-health, housing-grazing, predation, manure-management, compliance-system, markets, storage-logistics, scoring, observe.

## 1. Why this bundle

Livestock is where the corpus finds the deepest **state-model** defects: one aggregate
herd object is asked to represent dams, offspring, batches, parity and milking
strings at once, so a calving or a chick placement corrupts the clock the whole
lifecycle reads. It is also where "persisted but never consumed" is most common.
The manure audits add the only **money-invariant** findings in this bundle (the
pollution rider cap and an inexpressible provider schema), so they belong in the
same session as the herd/ledger seams they settle through.

## 2. Evidence base

| Slice | Audits | Severity | Richest audits |
|---|---|---|---|
| C05 animal entities | 10 | C1 H16 M43 L57 | sheep (22 findings), honey-bees (16), dairy-cow (15), swine (14) |
| C06 animal consequences | 10 | H3 M32 L47 | 05-broilers (13, 2H), 10-fish-pond (11), 04-layer-hens (10), 08-guardian-dogs (8) |
| C10 manure/waste | 6 | H5 M12 L15 | pit, waste-duty |

Shared defects that appear in both entity and consequence views: herd clock/cohort
collapse, copper withdrawal, pond capital, guardian lifecycle, litter authorities,
disposal compounding. Count each once.

## 3. Shared root causes

1. **One aggregate herd object, no cohort/parity/weight seam** - calving, chick placement, weaning and milking all write the same clock.
2. **Persisted state with no consumer, or an unreachable branch** - `workingAnimal`, `lastSplitTick`, `clampHoldDays`-style fields, `enableDisposalCompounding`, `massMortality` marker.
3. **Duplicated or unwritten authorities** for one quantity - SCC tables, milk price, litter condition, thermal bands, bloom calendar, withdrawal stamps.
4. **Sale exits bypass state truth** - hive resale, guardian auction, product head removal, carcass outlets.
5. **Ledger side-effects missing on tool/Night paths** - copper deaths, hatchery egg cost, pond stocking basis, waste fines without a cash floor.
6. **Provider schema drops handler arguments** - `manage_manure` cannot express its own actions.

## 4. Work packages

### WP-L01 Offspring cohort, parity and weight seam (P0)
- **Problem:** Calving folds the calf into the dam herd and resets the whole herd's age; chick placement stamps day 0 on every bird; batch counts are never reconciled with herd head; a mature cow/ewe cannot re-breed after calving; purchased "bred" animals are silently open and `daysOpen` has no writer so every `open` status culls.
- **Evidence:** `beef-cow-calf#C-F01`, `C-F02`, `C-F03`, `broiler#B-F02`, `dairy-cow#DC-04`, `sheep#SHP-07`, `05-broilers#H1`, `#M5`, `goose#... shared-water`.
- **Files:** `livestock-breeding.ts#advanceHerdGestation`, `poultry.ts#placeChicks`, `#advanceLayerProgramNight`, `livestock-tick.ts#advanceHerdForTick`, `livestock-value.ts#removeHeadAndValue`, `livestock-cohorts.ts#cullClassForHerd`, `state/herd-state.ts#daysOpen`, `registry-livestock-sales.ts#buyLivestock`.
- **Change:** Persist offspring cohorts (head, birth day, weight curve) and mature parity/born date; never write `daysSinceBirth: 0` onto the dam; track `milkingHead` separately; derive herd age/weight as a head-weighted mean over cohorts and recompute on removal; seed breeding from `daysBred`; require `open && daysOpen > 90` before `open_cow`; apply `minAgeDays` only to never-bred animals; apportion batch head on every persisted loss.
- **Acceptance:** a cow that calves at day 1,000 is still 1,000 days old and weans at 180; a second broiler batch does not inherit the first's age/weight; a ewe 45 days post-lambing breeds; batch counts sum to herd head after a 10% mortality night; a 10-day calf is still refused at market weight.
- **Coordination:** overlaps backlog livestock-husbandry clusters; this is the highest-collision area with another session - check claims before editing `livestock-breeding.ts`, `poultry.ts`, `herd-state.ts`.

### WP-L02 Guardian-dog lifecycle and identity (P0)
- **Problem:** The auction outlet pays cash for a guardian dog despite its no-product identity; range-housed dogs can never be made protectable; bite-liability readout and Night poster use different triggers; dead ids consume the 4-dog cap; `workingAnimal` is persisted but never read; `yard` housing is scored as confined.
- **Evidence:** `guardian-dog#GD-04`, `#GD-05`, `#GD-06`, `#GD-08`, `08-guardian-dogs#GD-01`, `#GD-02`, `#GD-03`, `#GD-05`, `#GD-08`.
- **Files:** `registry-livestock-depth.ts#auctionBookValueCentsPerHead`, `registry-livestock-sales.ts`, `predation.ts#assignGuardian`, `#predationRisk`, `wellbeing-system.ts#guardianDogBiteProbability`, `#postGuardianDogLiability`, `livestock-welfare.ts#herdWelfare`, `livestock-constants.ts#HERD_HOUSING_CAPS`, `invariants-livestock.ts#PREDATOR_CONTROL_IDS`.
- **Change:** Refuse guardian sale in auction/sell/cull with `NO_SALE_OUTLET` + disposal path; initialise yard siting at purchase or refuse range purchase; prune dead ids before the cap; persist a seeded bite event and post from it once; consume or delete `workingAnimal`; map `yard` to outdoor welfare; migrate legacy control ids.
- **Acceptance:** auction on a dog returns `NO_SALE_OUTLET` with cash/head unchanged while swine settles; buy range dog → repair → water → walk → assign returns `ok:true` with non-zero predation reduction; four dead dogs then a new live dog assigns; a handling day posts exactly one liability equal to the readout.

### WP-L03 Reportable-disease authority end to end (P1)
- **Problem:** A paid vet clears HPAI/ASF/PRRS including quarantine and radius; the standstill radius fails open for a second swine herd; natural poultry HPAI infection publishes no report prompt; HPAI milk hold is applied as 3.5 days instead of 14.
- **Evidence:** `swine#SW-H1`, `dairy-cow#DC-08`, `swine#SW-M5`, `broiler#B-F03`, `03-dairy-cow-and-milk#M-01`.
- **Files:** `livestock/call-vet.ts#callVetLivestock`, `livestock-disease.ts#clearHerdDisease`, `#advanceHerdDisease`, `livestock-sale-gate.ts#persistedZoneDistanceMiles`, `livestock-reportable.ts#orderStandstill`, `#applyDairyHpaiMilkHold`.
- **Change:** Keep reportable orders until expiry/depopulation and refuse vet clears with a code naming `depopulate`; treat unresolved distance as inside the radius; alert `manage_livestock action=report_disease` on natural infection; multiply the milk hold by `TICKS_PER_DAY`.
- **Acceptance:** `call_vet` on ASF/HPAI is refused and the standstill remains while a respiratory infection still clears; a second swine herd is refused `STANDSTILL_BLOCK`; seeded HPAI blocks sale, exposes report, pays indemnity once; the milk hold runs 56 ticks and refuses collection through day 14.

### WP-L04 One carcass settlement for every outlet (P1)
- **Problem:** `send_to_processing` applies dressing share, catalog carcass price and acceptance gates; `process_livestock` mints from live weight with no dressing share and a species default fallback.
- **Evidence:** `broiler#B-F01`, `feedlot-cattle#FF-F03`.
- **Files:** `tools/registry/markets.ts`, `tools/registry/animal-care.ts#process_livestock`, `animal-enterprises.ts#livestockProductLotAmounts`.
- **Change:** Extract `carcassSettlementForHerd(herd, species)` returning `{weightLb, dressingShare, grade, grossCents}` and call it from both outlets; add the weighed-pen gate to the farm outlet.
- **Acceptance:** the same herd and head yield identical cents at either outlet; unweighed/withdrawn/diseased batches are refused at both with the same code.

### WP-L05 Breeding, genetics and season gates (P1)
- **Problem:** Inbreeding ceiling is advisory; sire EPDs stop at birth weight; purchased sheep carry no age; `advanceReproduction` ignores `BREEDING_WINDOWS`; the voluntary-wait authority is duplicated.
- **Evidence:** `sheep#SHP-12`, `beef-cow-calf#C-F05`, `sheep` purchase age, `dairy-operations.ts#REBREEDING_WAIT_DAYS`.
- **Files:** `livestock-genetics.ts#selectionIndex`, `#selectMatings`, `registry-livestock-husbandry.ts#breedLivestock`, `livestock-growth.ts#advanceReproduction`.
- **Change:** Enforce the ceiling and a ewe season in the live action; feed weaning/yearling/marbling EPDs into bounded growth and grade; stamp real purchase age; keep one voluntary-wait constant.
- **Acceptance:** a half-sib mating is refused; two sires with different weaning EPDs produce different bounded growth; a 45-day-post-lamb ewe breeds; the 240-day advisory is reported for ewe/sow.

### WP-L06 Growth curves vs days-on-feed (P1)
- **Problem:** The feedlot growth curve doubles as purchase age; phase bands are keyed to absolute age so a 180-day feeder never leaves `grower`; the broiler curve jumps at day 64; the layer market weight is documented 1.8 kg against source 2.0.
- **Evidence:** `feedlot-cattle#FF-F02`, `#FF-F04`, `broiler#B-F04`, `layer-hen#L-F06`.
- **Files:** `livestock-growth.ts#SPECIES_GROWTH_CURVES`, `#weightAtAgeKg`, `livestock-ration.ts#cattlePhaseForAgeDays`.
- **Change:** Track `daysOnFeed` for phase/finishing gain and keep an age curve for readouts; hold `marketWeightKg` at the lifespan cap; correct or re-calibrate the 1.8 kg claim across all consumers.
- **Acceptance:** at placement (age 180) the curve reads ~380 kg and after 180 days on feed ~650 kg with finisher factor 1; `weightAtAgeKg('broiler', 64) === 3.5`; `weightAtAgeKg('layer', 500) === 2`.

### WP-L07 Poultry lifecycle, brooder and egg quality (P1)
- **Problem:** Registering a layer flock strictly lowers lay; `check_brooder` sets a temperature the discipline grades as cold (2% loss/night on days 4-20); hatchery egg cost is capitalised but never carried into herd value; floor-egg aging ignores coop temperature and shell quality never decays.
- **Evidence:** `layer-hen#L-F01`, `05-broilers#H2`, `#M3`, `#M6`, `04-layer-hens#M-01`, `#M-02`, `#L-01`.
- **Files:** `livestock-tick-helpers.ts#productUnitsPerHead`, `poultry.ts#layerLayMultiplier`, `#pay`, `species-husbandry.ts#performSpeciesChore`, `#floorEggNightPatch`, `#eggChoreGrade`.
- **Change:** Give unregistered flocks an age-derived default laying factor and never let registration pay less than the baseline; expose one `brooderTargetC(ageDays)` and set exactly that; credit hatchery cost into herd value with a per-batch basis (or expense at set time); stamp `holdingTempC` at egg-lot creation and decay shell by age.
- **Acceptance:** two identical 60-hen flocks at 14 h produce the same or more when registered, and a molting flock produces less; day-4 brooder lands within 2 C of target and the next Night reports no `BROODER_COLD`; set→hatch→place raises herd value by the capitalised cost; 34 C floor eggs degrade strictly faster than 20 C.

### WP-L08 Dairy operations authority (P1)
- **Problem:** Milk is priced 2.2x its documented anchor; dry-off at day 245 contradicts the 305-day lactation; two SCC tables and three mastitis withdrawal values disagree; collection needs no bulk tank; the lactation curve and tank chore are dead; SCC decays for free and resets at calving; per-cow SCC is overwritten at collection.
- **Evidence:** `dairy-cow#DC-03`, `#DC-01`, `#DC-02`, `#DC-05`, `03-dairy-cow-and-milk#L-01`, `#L-02`, `#L-04`.
- **Files:** `catalog/data/products/livestock.json`, `registry-livestock-sales.ts#livestockProductBaseQuoteCents`, `dairy-operations.ts#DAIRY_DRY_OFF_LACTATION_DAY`, `#MILK_SCC_THRESHOLDS`, `calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt`, `livestock-husbandry.ts#TREATMENT_PRODUCT_RULES`, `registry-livestock.ts#collectLivestock`, `care.ts#CARE_TASK_SPECS`.
- **Change:** Set milk to its anchor with an asserted unit; dry off at `next calving - 60` or publish the 245-day window and recompute the RHA; import one SCC table into both gates; keep a separate milk withdrawal in hours; require a delivered tank for collection; add `tank_check` reading `tankTempC`; gate SCC decay on a paid course and keep per-cow rows.
- **Acceptance:** 25 lb/day settles at 475¢ before quality with multipliers still applied; a 450k cow is treated the same at collection and settlement; milk returns after ~4 days while meat stays held; no tank refuses collection naming `buy_machine`.

### WP-L09 Minerals, withdrawal and residues (P1)
- **Problem:** The nightly copper dose attributes a whole mineral reserve with no ledger entry; per-head withdrawal stamps are invisible to `herdWithdrawalActive` and the day-to-tick conversion is one day late; copper deaths remove head/value without a write-off; the vet fee posts without a cash check; donation skips the withdrawal probe.
- **Evidence:** `sheep#SHP-01`, `#SHP-02`, `#SHP-03`, `#SHP-04`, `06-sheep#F-01`, `#F-05`, `01-beef-cow-calf#L-04`.
- **Files:** `livestock-nutrition.ts#applyNightlyCopperDose`, `#applyCopperPoisoning`, `food-safety.ts#herdWithdrawalActive`, `livestock-cohorts.ts#checkAnimalSaleAllowed`, `registry-livestock-followups.ts#mineralsFollowup`, `tools/registry/community.ts`.
- **Change:** Consume the assessed copper lot and post one once-keyed vet entry; scan individual stamps from the withdrawal gate; use `yearIndex*1460 + (day-1)*4`; post balanced write-off entries for deaths; settle vet cost through `payOrAccrue`; pass the withdrawal probe into donation.
- **Acceptance:** a copper-free reserve adds no deaths or posting while a copper lot posts exactly one entry; copper-dosed wool is refused until day 28 and clears the morning of day 29; a 2 kg mix dose drops the ledger by exactly the herd value drop; a withdrawn lot is refused at donation.

### WP-L10 Apiary state machine and bloom calendar (P2)
- **Problem:** Contract settlement requires same-day flowering despite recorded overlap; the booking deposit is a receipt but gated as a payment; split recovery reads an unwritten `lastSplitTick`; winter-killed colonies leave the apiary asset uncredited; the bloom calendar mixes a January month scale with March run days (inverts the nectar penalty); potato is listed as a bloom crop with zero pollination sensitivity; siting never rejects and queenless hives count as pollinating.
- **Evidence:** `honey-bees#HB-01`, `#HB-02`, `#HB-03`, `#HB-05`, `#HB-14`, `#HB-16`, `09-honey-bees#HB-02`..`#HB-06`.
- **Files:** `bees.ts#apiaryBloomActive`, `#createApiarySystem`, `#updateColony`, `#effectiveHives`, `#beeDriftExposureFactor`, `apiary-gates.ts#splitGate`, `registry-apiary-contracts.ts`, `registry-livestock-bees-actions.ts`, `apiary-quality.ts#BLOOM_CROPS`, `#assessHiveSiting`.
- **Change:** Settle delivery on `bloomOverlapDays > 0` (same-day only scales the fee); one deposit basis; write `lastSplitTick`; floor population and post a once-keyed winter loss entry; convert bloom windows through `runDayFromCalendarDate` in engine and observation; reconcile `BLOOM_CROPS` with `CROP_POLLINATION`; weight effective hives by queen status; return `allowed:false` for hazardous siting; add an apiary incident path.
- **Acceptance:** a delivered contract settles even when bloom ended before `endDay`, zero overlap pays only the 25% booking share; a second split inside recovery is refused; a starved colony reaches 0 and is reported dead; on April 15 `apiaryBloomActive` is true and December 1 false; a queenless colony counts 0.

### WP-L11 Fish-pond production, capital and season (P1)
- **Problem:** Grade-C lots have no lawful outlet and are neither alerted nor disposable; Night growth ignores season; the stocking basis is capitalised but never relieved and harvest mints inventory with no ledger entry; structure wear is charged without a production gate; the preview always shows +1; a mass-mortality marker has no consumer; worker-gated actions consume no labour.
- **Evidence:** `fish-pond#FP-05`..`#FP-08`, `#FP-12`..`#FP-14`, `10-fish-pond#F2`, `#F3`..`#F9`, `#FISH-N1`, `#NEW-01`.
- **Files:** `animal-enterprises.ts#fishLotConsumptionBlock`, `#sellFish`, `#advanceAquacultureNight`, `#pondActionInSeason`, `#stockFishPond`, `#harvestFishPond`, `#fishPondStatus`, `scoring.ts`.
- **Change:** Settle C lots at 0.85 or dispose with a posted loss; gate Night on season; relieve stocking basis to `inventory` at harvest and write the dead share to `losses`; scale wear and derive an integrity gate from condition; compute the preview from the real rule; clear stocking stamps at harvest; deduct worker hours; add a `fish` catalog row.
- **Acceptance:** a C pond either pays `lb*500*0.85` or is disposed with a posted loss and zero inventory; after stock→harvest→sale the stocking asset is zero and income equals revenue minus costs; a late-stocked pond stops accumulating after season close; the under-ration preview is +0.5.

### WP-L12 Manure provider schema (P0)
- **Problem:** `manage_manure` has no `inputSchema`, so the fallback keeps only words in the description: `kind`, `capacityKg`, `kg`, `distanceKm`, `feedstockKg`, `fieldId` are dropped. A native caller cannot register, haul, pile or apply.
- **Evidence:** `manure/compost-windrow#MNP-CMP-01`, `lagoon#MNP-LAG-01`, `pit#MNP-PIT-01`, `stockpile#MNP-STK-01`.
- **Files:** `tools/registry/manure-storage.ts:85-90`, `tools/input-schema-fallbacks.ts`, `tools/registry.ts#fallbackInputSchema`, `#mutationToolArgKeys`.
- **Change:** Hand-write a closed action-specific schema (or name every argument and add the tool to `REQUIRED_TOOL_ARGS` with per-action alternatives).
- **Acceptance:** the exported schema contains all handler keys and a register+haul+pile+apply sequence works from declared args; unknown keys remain `VALIDATION_ERROR`; `ignoredArgPolicyReport()` is clean.
- **Coordination:** generalises to every schema-less mutation tool - coordinate with plan 12 (operations).

### WP-L13 Pollution-rider cap (P0)
- **Problem:** Rider state persists only `{active, capCents}` and every liability computation subtracts the full cap again with `alreadyPostedCents: 0`, so one premium covers unbounded penalties across spills and crop years.
- **Evidence:** `manure/waste-duty#WD-01`.
- **Files:** `waste-system.ts#pollutionLiabilityCents`, `#pollutionRiderFor`, `#activatePollutionRider`.
- **Change:** Persist `remainingCapCents`/`consumedCents`, decrement by the absorbed amount in the Night accrual, pass it as `alreadyPostedCents`, stop at zero and require a priced renewal.
- **Acceptance:** two 60,000¢ spills under a 100,000¢ rider absorb 60,000 then 40,000 and the second posts 20,000¢; with no rider each spill posts its full capped liability.

### WP-L14 Overflow pricing and liability (P1)
- **Problem:** Overflow is fined once per episode while the facility stays full, and clamped mass is destroyed with a flat fine but no pollution liability, violation record or enabling tool.
- **Evidence:** `lagoon#MNP-LAG-02`, `pit#MNP-PIT-02`, `stockpile#MNP-STK-02`, `compost-windrow#MNP-CMP-03`.
- **Files:** `manure-storage.ts` (571-624), `waste-system.ts#pollutionLiabilityCents`.
- **Change:** Charge per Night over capacity (or per kg), keep the mark only for notice de-duplication, post per-kg liability, record a violation and add `enablingTool: 'manage_manure'`.
- **Acceptance:** 30 overflow nights post 30 fines (or a per-kg total) plus liability and violation; hauling below freeboard clears the mark without a same-night double fine.

### WP-L15 Compost turn labour settlement (P1)
- **Problem:** `turnCompost` records 1.5 h/turn with `costCents: 0`; the cure Night charges cash for turns + cure while the tool already charged the same owner hours. An uncured windrow is never charged for its turns.
- **Evidence:** `compost-windrow#MNP-CMP-02`, `lagoon#MNP-LAG-03`, `pit#MNP-PIT-03`, `stockpile#MNP-STK-03`.
- **Files:** `manure-storage.ts#turnCompost`, cure labour block, `tools/registry/manure-storage.ts`.
- **Change:** Settle turn labour at turn time and exclude it from the cure charge (or drop the owner-hour charge); return real `labourCostCents`.
- **Acceptance:** a 3-turn + cure windrow totals `(3*1.5+2)*rate` exactly once across ledger and wellbeing; an uncured windrow charges its 3 turn hours once with no cure posting.

### WP-L16 Manure application spreader/capacity gate (P1)
- **Problem:** Manure moves from storage to field instantly and free: no machine binding, hours, labour or cash, so "insufficient spreader capacity" cannot happen although the storage side is fully constrained.
- **Evidence:** `management-plan#MMP-01`, `waste-duty#WD-03`.
- **Files:** `tools/registry/manure.ts` (840-852), `applyManure`, `haulLoadGate`, `createOperationWorkOrder`.
- **Change:** Require a capable spreader, book machine hours and a per-load cost (or an operation work order), reuse haul-load capacity, refuse `NO_CAPABLE_EQUIPMENT` + `buy_machine`.
- **Acceptance:** no spreader returns a specific refusal with field/storage unchanged; with one, hours and cost post once; nutrient math and setback/winter gates are unchanged for identical inputs.

### WP-L17 Waste Night affordability and deadline severity (P1)
- **Problem:** Waste fines and automatic cure post directly without a cash floor while another class of liability uses `payOrAccrue`; the dead-stock deadline hardcodes the 48 h midpoint instead of per-herd severity.
- **Evidence:** `waste-duty#WD-04`, `compost-windrow#MNP-CMP-04`, `waste-duty#WD-02`.
- **Files:** `waste-system.ts` (533-555, 602-619, 662), `automation.ts#payOrAccrue`, `finance/obligations-night.ts#postUncoveredObligation`, `livestock-husbandry.ts` (1502, 1581).
- **Change:** Route every waste fine and cure charge through one settlement helper; derive `deadStockConditionSeverity` per herd in the overdue loop.
- **Acceptance:** zero cash + 50,000¢ penalty posts 0 cash and a 50,000¢ payable; a 20%-health herd gets 72 h in both waste and husbandry; a healthy herd keeps 24 h.

### WP-L18 Sale exits and grade truth (P1)
- **Problem:** Hive resale pays raw value bypassing taint/residue/queen/standing/withdrawal; carcass grade omits withdrawal/clinical/welfare; `processing` is not an unsound grade; live/cull/auction outlets skip the late-sale haircut; product-sale head removal is not bound to lot lineage; processor acceptance echoes a caller grade; wool lots keep their shearing-day grade forever and hard-code moisture taint off.
- **Evidence:** `09-honey-bees#HB-01`, `feedlot-cattle#L-01`, `broilers#B-02`, `swine#F-SW-02`, `beef-cow-calf#L-05`, `06-sheep#F-02`, `#F-03`, `#F-04`.
- **Files:** `bees.ts#sellHiveColony`, `livestock-processing.ts#swineCarcassGrade`, `#meatChickenGrade`, `#processorDeliveryAcceptance`, `food-safety.ts#UNSOUND_LOT_GRADES`, `livestock-sale-gate.ts#livestockSaleGate`, `registry-livestock-sales.ts#sellLivestockProduct`, `livestock-husbandry.ts#applyWoolClip`.
- **Change:** Price hive resale by the disposal grade and refuse residue/withdrawal/standing; fold persisted withdrawal/clinical/welfare into shared grade helpers; add `processing` to unsound grades; publish `lateSaleFeedWaste` on live outlets; resolve sale head from `sourceHerdId`; remove the caller `carcassGrade`; stamp wool `storageQuality` and derive moisture from weather/pen wetness with one price reader.
- **Acceptance:** a C colony sells at 0.72x and a residue colony is refused with `dispose_colony`; a withdrawn herd grades `processing` and is refused; a `processing` lot cannot mint at 0.95x; a 300-day live sale reports a late-sale discount; passing `carcassGrade:'A'` cannot change a C herd; a damp B wool clip steps to C.

### WP-L19 Pen hygiene and litter authorities (P1)
- **Problem:** Pen condition/ammonia decay only for predation-registered herds; ammonia reads `predation.beddingConditionPct` while `manage_litter` writes `speciesDetail.litterConditionPct`; pen-cleaning due is feedlot-only; swine has no detail kind so even universal chores are rejected and no pen cleaning is tracked.
- **Evidence:** `02-feedlot-cattle#M-01`, `05-broilers#M4`, `07-swine#F-SW-01`, `#F-SW-05`.
- **Files:** `livestock-husbandry.ts#penConditionGainFactor`, `#ammoniaPpmForHerd`, `predation.ts#advancePredationNight`, `species-husbandry.ts#detailKindFor`, `care.ts#penCleaningDueDays`.
- **Change:** Derive pen condition from manure load and cleaning age in the livestock tick with one litter authority; generalise pen-cleaning due; add a swine detail kind.
- **Acceptance:** an unregistered feedlot pen mucked on schedule keeps gain 1 with no ammonia notice while 14 un-mucked days penalize; a swine pen older than 7 days raises `pen_cleaning_due`; swine `mortality_pickup` posts and pairs the death.

### WP-L20 Disposal compounding clock (P1)
- **Problem:** `enableDisposalCompounding` is read nowhere, so compounding runs unconditionally; multi-carcass lateness uses the newest death for every outstanding key, permanently understating the oldest.
- **Evidence:** `01-beef-cow-calf#M-01`, `#M-02`, `02-feedlot-cattle#M-02`, `#M-03`, `03-dairy-cow-and-milk#M-02`, `#M-03`, `04-layer-hens-and-eggs#M-03`, `#M-04`.
- **Files:** `finance/lifecycle-night.ts#disposalCompoundingNight`, `livestock-husbandry.ts#advanceDisposalCompounding`, `#staleDisposalClock`, `#disposalCompoundingPreview`.
- **Change:** Guard on the flag while keeping the preview (or delete the flag and fix lat.md); compute days-late per outstanding ordinal and post one capped charge per death key.
- **Acceptance:** flag unset with a stale carcass → no fines entry and a positive preview; flag set → exactly one keyed entry and a Night re-run posts nothing; deaths 90 days apart price from the oldest death.

### WP-L21 Nutrition, water and thermal observation (P2)
- **Problem:** `herdHasTickReserves` ignores pasture intake; per-head hunger/thirst tiers are never surfaced; thermal bands are species-blind with no species-specific heat alert or chore; `sharedWater` is never passed.
- **Evidence:** `01-beef-cow-calf#L-01`, `#L-02`, `#L-03`, `broiler#B-F05`, `layer-hen#L-F07`, `sheep#SHP-05`, `swine#SW-L3`.
- **Files:** `livestock-tick.ts#herdHasTickReserves`, `livestock-reserves.ts#herdDetailNutritionStatus`, `#nutritionShareAlerts`, `livestock-ration.ts#thermalBandsForDay`, `#heatFactorForHerd`, `observe-alerts.ts`, `livestock-disease.ts#withinHerdContactFactor`.
- **Change:** Gate care on resolved feed sufficiency (including pasture); publish hunger tiers in observation; add species sensitivity multipliers and per-species heat alerts naming enabling tools; pass a trough-layout-derived `sharedWater`.
- **Acceptance:** adequate pasture with an empty reserve → no care penalty; a starving herd publishes `worstHunger` with ids and an enabling tool; at 33 C a broiler's intake factor is ≤ a beef cow's; separate troughs → 0.75 contact factor.

### WP-L22 Pre-purchase guide, tool/catalog surfaces and animal value (P2)
- **Problem:** `livestockGuide` is dairy-only; advertised aliases/SKUs/actions drift from handlers (`beef_feedlot` rejected, 60-head starter not enforced, dead sheep actions, broiler phase SKUs); young stock is priced flat per head regardless of weight; spent hens out-price prime; swine buy-to-finish is structurally loss-making; feed quality/ration history is not persisted; swine purchase stamps up to 8 sows and facility stage is not enforced.
- **Evidence:** `feedlot-cattle#FF-F06`, `sheep#SHP-08`, `swine#SW-L2`, `#SW-M1`..`#SW-M4`, `#SW-M7`, `layer-hen#L-F02`, `#L-F03`, `beef-cow-calf#C-F04`, `feedlot-cattle#FF-F05`, `swine#SW-M3`.
- **Files:** `tools/livestock/livestock.ts#livestockGuide`, `livestockToolEntries`, `registry-livestock-sales.ts#canonicalSpeciesId`, `catalog/schemas.ts#ANIMAL_IDS`, `livestock-ration.ts#SPECIES_RATIONS`, `registry-livestock.ts#SHEEP_ACTION_ALIASES`, `livestock-processing.ts#beefCarcassGrade`, `livestock-depth.ts#feedHazard`.
- **Change:** Parameterise the guide by species; fix or delete advertised aliases and minimums; price young stock from persisted weight; cap spent-hen discount below prime; recalibrate pork or publish farrow-to-finish; persist cumulative grain/grass days and key hazards on product id; stamp sows only for breeding purchases and gate facility stage.
- **Acceptance:** `get_livestock_guide species:sheep` returns the sheep card; `head: 59` layers returns `BATCH_BELOW_MINIMUM`; a 250 kg calf pays more than a 180 kg calf; 170 hay days + 1 grain day still grades at most select; buying 100 finishers reports 0 sows.

## 5. Suggested session split

| Sub-session | Work packages | Rationale |
|---|---|---|
| A - Herd model | WP-L01, WP-L05, WP-L06, WP-L07 | Shared clock/cohort seam; one context can hold the herd state model |
| B - Safety and outlets | WP-L02, WP-L03, WP-L04, WP-L09, WP-L18 | Withdrawal/quarantine/sale truth; touches food-safety and gate helpers |
| C - Species systems | WP-L08, WP-L10, WP-L11 | Dairy/apiary/pond, each self-contained |
| D - Waste and manure | WP-L12, WP-L13, WP-L14, WP-L15, WP-L16, WP-L17, WP-L20 | One subsystem; P0s first |
| E - Hygiene and readouts | WP-L19, WP-L21, WP-L22 | Lower-severity fidelity work |

## 6. Coordination and deferral notes

- **Shared files:** `livestock-tick.ts`, `livestock-husbandry.ts`, `registry-livestock*.ts`, `waste-system.ts`, `manure-storage.ts` are the most contended files in the repo. Before editing, check `gameplay_ux_reports/LEDGER.json` status for the matching report and `git status` for modified files. If another session is editing them, **move the WP to the back of your queue** and take an unrelated WP (see `00-coordination-and-deferral-protocol.md`).
- **Overlap with core backlog:** livestock-husbandry/health/housing clusters, manure-management, predation, compliance-system; `core_proposals/04` and `/05` already frame the backlog side - link, don't duplicate.
- **Owner decisions:** offspring-cohort scope; reportable clear policy; manure sale outlet vs application-only; deposit basis; species heat multipliers; dairy dry-off window; swine economics; disposal compounding opt-in; 500 AU statutory reading; copper lot settlement.

## 7. Definition of done

- Each P0/P1 WP lands with a targeted test implementing its positive and negative acceptance scenario, and the named representative audit is re-read to confirm closure.
- Only targeted checks (`biome` on touched files, specific test files); never the full suite or full check chain.
- Record closed finding ids per audit path in the session progress note, and update `LEDGER` through its rebuild script if the workflow requires it.
