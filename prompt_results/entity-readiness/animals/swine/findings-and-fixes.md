# Findings and fixes - swine

Re-audit against current source. This file supersedes the earlier pass. Evidence classes:
**source-verified** (read in current `src/` or catalog data), **committed-artifact**
(existing tests/data), **runtime-probed** (none in this pass - the operator forbade
running tests, the check chain or a live model provider), **historical** (earlier
report only).

## Closed in this pass (verified against current source; not re-reported as open)

### SW-01 - RESOLVED: ASF/PRRS standstill and trace-back
- Evidence: `src/farmbench/engine/livestock-reportable.ts#SWINE_REPORTABLE_PATHOGENS`
  is `['asf','prrs']`; `standstillDaysFor` reads
  `CALIBRATED_DISEASE_RESPONSE.asfSwine.traceBackLockDays` (30) and
  `orderStandstill` persists `standstillRadiusMiles` from
  `asfSwine.standstillMiles` (3). `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
  returns `STANDSTILL_BLOCK` from the persisted radius and `QUARANTINE_BLOCK`
  from the persisted quarantine. **source-verified**; runtime not re-probed.

### SW-03 - RESOLVED: `BREEDING_WINDOWS` swine key
- Evidence: current `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS`
  has `sow: { minAgeDays: 240, minConditionScore: 2.5, gestationDays: 114 }`
  alongside `doe`. The catalog `cycle` ("114 d gestation"), `REPRODUCTION_CURVES.sow`
  (114) and the breeding window now agree. **source-verified**.

### SW-04 - RESOLVED at source: quarantine binding and feed-hazard refusal
- Evidence: `src/farmbench/tools/livestock/registry-livestock-sales.ts#quarantineHerd`
  persists a 14-day default deadline clamped to 90 and never shortens an existing
  deadline; `livestockSaleGate` blocks on `herd.quarantineUntilDay`. DON/mouldy-lot
  pressure reaches the tick through `src/farmbench/engine/livestock-tick.ts`
  (`feedHazardHealthFactor` at a hazardous active lot: feed-quality cut, health
  penalty and mortality), not a cosmetic notice. **source-verified**; runtime not
  re-probed.

## Open findings

### SW-18 - `process_livestock` mints pork at herd-average weight from newborn head (Critical, money mint)
- Evidence: `src/farmbench/tools/registry/animal-care.ts#process_livestock`
  accepts any `headCount <= herd.head` and mints a catalog-priced lot through
  `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts` using
  `herd.avgWeightKg` (or `DEFAULT_CULL_WEIGHT_KG`) for every head. It has no
  per-head weight, market-readiness or processor-weight gate, unlike
  `send_to_processing` (`processorDeliveryAcceptance` + `processorWeightBounds`).
  `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` adds a
  10-head litter with no book value. Worked example (source arithmetic): a herd
  of 11 head at `avgWeightKg` 140 and book value 30,000c processes 10 head as
  `pork`: quantity = round(10 x 140 / 0.4536) = 3,086 lb, lot value
  75 x 3,086 = 231,450c, book removed round(30,000 x 10/11) = 27,273c, so
  ~204,177c posts to livestock sales and 231,450c of inventory is minted. The
  lot then sells through `sell_product` at the catalog pork price.
- Impact: a repeatable money mint (each 160-day farrowing can be converted at
  the adult herd average), and the two processing outlets enforce different
  gates.
- Fix: in `process_livestock`, derive weight per removed head (individual
  `weightKg` when present, else `weightAtAgeKg` at that head's age) and refuse
  swine head below `processorWeightBounds` / market readiness; route pre-market
  head through the piglet/weaned path. Never apply the herd average to newborn
  head.
- Regression: positive - processing 10 newborn piglets as `pork` is refused and
  the piglet path still works, while one finished 140 kg hog mints its ~17,127c
  pork lot; negative - a single finished hog processes exactly as today.

### SW-02 - Stage-role collapse: nursery/sow are not live roles (Medium)
- Evidence: `src/farmbench/engine/calibrated-livestock.ts#livestockRoleForHerd`
  (the only sow/nursery discriminator) has no live caller; its wrapper
  `resolveLivestockRoleForHerd` and `housingCapForLivestockRole` are also uncalled.
  `resolveLivestockRoleBaseline('swine')` always normalises through
  `SPECIES_ID_ALIASES` (`swine_finish -> swine`) and `ENGINE_SPECIES_TO_CALIBRATED`
  (`swine -> swine_finish`), so a herd is always a finisher for the live readers in
  `src/farmbench/engine/livestock-growth.ts`. `sowHead` is persisted by
  `buyLivestock` (`Math.min(MAX_SOW_HEAD, head)`) and bounded by
  `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`, but no
  production or read path consumes it, and `advanceHerdGestation` adds
  `REPRODUCTION_CURVES.sow.litterSize` (10) per herd farrowing regardless of
  `sowHead` (8 sows still produce one 10-piglet litter).
- Impact: the advertised 0-8 sow band and the three facility stages do not change
  production; a 100-head finisher purchase is stamped as 8 sows.
- Fix: `src/farmbench/engine/livestock-growth.ts` (route weight/wean readers through
  `resolveLivestockRoleForHerd`) and `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`
  (scale litter by persisted `sowHead`); `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`
  should stamp `sowHead` only on a sow-role purchase.
- Regression: positive - an 8-sow herd weans more piglets and reports a sow weight
  distinct from a finisher; negative - a plain finisher purchase has no `sowHead`
  and stays on the 140 kg track.

### SW-05 - Vet visit clears an ASF/PRRS standstill before the 30-day lock (High)
- Evidence: `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` calls
  `clearHerdDisease(herd)` for any disease record after a `vet_visit` script
  (`issue_vet_script`, 8,000 cents) and an 8,000-cent fee. `clearHerdDisease`
  deletes the whole `disease` object, including `standstillRadiusMiles`,
  `quarantined` and `daysRemaining`. The 30-day trace-back lock in
  `livestock-reportable.ts#orderStandstill` is therefore bypassable for 16,000
  cents.
- Impact: reportable-disease compliance is economically trivial to shed; the
  "lock survives ticks until 30 days elapse" contract is false when a vet script
  is bought.
- Fix: `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` - refuse to
  clear reportable pathogens (`isReportablePathogen(herd.disease.pathogen)`),
  returning a code that points at `standstill_status`; ordinary respiratory/
  enteric disease may still be cleared.
- Regression: positive - an ASF standstill still blocks sale after a vet visit;
  negative - a non-reportable respiratory case is cleared as today.

### SW-06 - Swine enters at market weight, so the 1.5->7->140 kg track is bypassed (High)
- Evidence: `src/farmbench/catalog/data/animals/animals.json` sets
  `purchase_age_days: 180`; `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg`
  on the 120-day swine curve returns about 146 kg at 180 days; the live tick caps
  at `CALIBRATED_CAP_WEIGHT_KG.swine` = `marketWeightKg` 140
  (`src/farmbench/engine/livestock-tick.ts#finalizeHerdTick`). Gain above the cap
  is zero through `src/farmbench/engine/livestock-health.ts#cohortGrowthPotentialKg`.
  `buyLivestock` seeds no feeder weight for swine (the feedlot branch is the only
  one). The wean gate's minimum weight is `WEAN_MIN_WEIGHT_SHARE` 0.35 x 7 kg =
  2.45 kg and reads the herd average (`src/farmbench/engine/livestock-growth.ts#weanEligibility`),
  which is 140 kg, so every wean passes regardless of piglet weight.
- Impact: a bought pig starts finished; heat, ration and FCR all act on a mature
  animal; the "wean at 7 kg" contract is not enforced per head.
- Fix: purchase swine as feeder stock (a `FEEDER_PIG_PLACEMENT_WEIGHT_KG` like
  feedlot's 380 kg constant, or a lower `purchase_age_days`) and make
  `weanEligibility` read a per-head/cohort weight (newborn curve weight) at or
  above `weanWeightKg`.
- Regression: positive - a purchased pig is below 140 kg and gains to 140 over
  about 120 days, and a 2.5 kg piglet is refused weaning; negative - an existing
  140 kg herd is unchanged when no purchase occurs.

### SW-07 - Buy-to-finish is structurally loss-making (High, economic)
- Evidence (source arithmetic): a 140 kg swine is 308.6 lb live; the processor
  path pays `weightLb * 0.74 * pork 75c/lb * grade`
  (`src/farmbench/tools/registry/markets.ts`, `swineCarcassGradeForHerd`), i.e.
  about 17,127 cents at grade A. The live/cull outlet
  (`src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead`,
  100 kg default or 140 kg at 165c/kg, condition factor <= 1) tops out near
  23,100 cents. Purchase is 30,000 cents/head plus starter feed 225 cents
  (7.5 kg x 30c). No outlet covers the purchase price before feed, labour,
  manure handling or bedding.
- Impact: the finisher enterprise always loses money; only the sow/piglet path
  (10 piglets x 5,000c per farrowing) can be positive, and that path depends on
  the SW-02/SW-06 gaps.
- Fix: re-anchor `animals.json` `purchase_price_cents_per_head` to feeder-stock
  value, or price feeder and market hog separately (a `purchase_price` by
  stage), and reconcile the pork 75c/lb anchor with the 0.74 dressing basis.
- Regression: positive - a finished hog's pork payout plus piglet/breeding
  margin covers purchase, feed and labour on a fixed seed; negative - a thin
  underweight hog still pays less than a finished one.

### SW-08 - `get_livestock_guide` is dairy-only (Medium)
- Evidence: `src/farmbench/tools/livestock/livestock.ts#livestockGuide`
  hardcodes `candidate.id === 'dairy_cow'`, `SPECIES_RATIONS['dairy_cow']`,
  `BREEDING_WINDOWS['cow']` and returns `speciesId: 'dairy_cow'`. A swine query
  gets dairy gestation/ration/lactation. It also publishes only `tMaxC/tMinC`
  weather.
- Fix: parameterise the guide by species (or add a swine branch) using
  `SPECIES_RATIONS.swine`, `BREEDING_WINDOWS.sow`, `SPECIES_GROWTH_CURVES.swine`
  and the swine facilities.
- Regression: positive - the swine guide names the four components, 114-day
  gestation, 140 kg/120-day market end and 100-head/8-sow caps; negative - the
  dairy guide output is unchanged.

### SW-09 - `buy_livestock` schema omits `facilityId` (Low)
- Evidence: `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`
  declares species/head/housing/housingId/lactating/lactationDay/daysBred only,
  while `buyLivestock` reads `facilityId` and binds
  `facility_swine_finisher_*`/`facility_swine_nursery_standard` to the herd.
- Impact: the only way to bind a swine facility to a purchase is an undeclared
  key that the provider schema never advertises.
- Fix: declare `facilityId` in the `buy_livestock` input schema and document the
  three swine facility ids.
- Regression: positive - a schema-valid call binds `facility_swine_finisher_small`;
  negative - an unknown facility id returns `UNKNOWN_ID` without a purchase.

### SW-10 - No swine heat alert, and welfare ignores ventilation/heat (Medium)
- Evidence: `src/farmbench/engine/observe-alerts.ts` builds heat-window alerts
  only for `layer`, `feedlot` and `broiler`; there is no `swine` branch.
  `src/farmbench/engine/livestock-welfare.ts#herdWelfare` reads cap, housing,
  health, litter bedding (swine is not litter), SCC, care and facilities, but not
  `ventilationAirflowHours` or heat. `heatIntakeFactor` does consume ventilation,
  density and water in `thermalReserveForHerd`, but no observation warns the
  agent before the hot day.
- Fix: add a swine heat-window alert (enabling `manage_livestock action:microclimate`
  and `manage_water_ops`) and include ventilation/THI in the welfare report.
- Regression: positive - a 34 C forecast raises a swine alert and drops intake;
  negative - a 25 C day raises nothing and intake stays 1.

### SW-11 - Silage substitute softens a missing protein/mineral penalty (Medium)
- Evidence: `src/farmbench/engine/livestock-ration.ts#evaluateRation` sets
  `substituteOnly` whenever any substitute is fed; swine's only substitute is
  `silage`. A corn+silage ration missing soy-meal, fodder-roots and mineral-mix
  returns `outputMultiplier` 0.7 instead of 0.45, even though silage cannot cover
  protein or mineral.
- Fix: evaluate substitutes per missing component, or exclude protein/mineral
  components from substitute coverage; keep 0.45 when a required protein or
  mineral is absent.
- Regression: positive - corn+silage scores 0.45; negative - the complete
  four-part card scores 1.

### SW-12 - ASF/PRRS can be self-declared and never occur naturally (Medium)
- Evidence: `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup`
  gates only HPAI on a persisted record/evidence; ASF/PRRS on a healthy herd
  simply issues the order. `src/farmbench/engine/livestock-disease.ts#HERD_PATHOGENS`
  contains only respiratory/enteric/mastitis/lameness (dairy adds HPAI), so no
  tick path can introduce ASF/PRRS into swine. `depopulationPlan` then pays a 50%
  indemnity on the standstill herd.
- Impact: the reportable path is operator-order-only; a healthy herd can be
  quarantined and depopulated at half book value with no outbreak.
- Fix: require a persisted outbreak or approved evidence for reportable swine
  pathogens in `reportDiseaseFollowup` (the HPAI pattern), and either add a
  seeded ASF/PRRS introduction or document the order-only model.
- Regression: positive - ASF report on a healthy herd is refused; negative - a
  report after a persisted outbreak is accepted.

### SW-13 - Swine facilities are manure-facility rows only (Low)
- Evidence: `facility_swine_finisher_small` (1,000 head, AU 0.4),
  `facility_swine_finisher_commercial` (2,400) and
  `facility_swine_nursery_standard` (3,500, AU 0.1) exist only in
  `animals.json#manure_facilities`; they have no cost, are not `HousingKind`s,
  and only the small finisher is referenced by
  `src/farmbench/engine/manure-management.ts` (`MF-START-SWINE`). `create_housing`
  will bind any facility to any housing kind.
- Fix: give the three facilities a cost and a housing/production-stage gate (or
  document explicitly that they are manure-facility templates only).
- Regression: positive - each of the three resolves and reports its design
  capacity; negative - a nursery facility cannot be assigned to a finisher herd.

### SW-14 - Standstill radius needs a caller distance for distinct premises (Low)
- Evidence: `src/farmbench/engine/livestock-sale-gate.ts#persistedZoneDistanceMiles`
  returns 0 only for the same premises (or a herd moved from the source
  premises), otherwise `undefined`; `distanceMiles` then falls back to the
  caller's `distanceToInfectedPremisesMiles`. The infected herd itself is blocked
  by `QUARANTINE_BLOCK`. SW-01's core is resolved; this is the residual distance
  authority.
- Fix: derive a persisted premises distance (or block when distance cannot be
  resolved for swine as the poultry control-zone path does).
- Regression: positive - a neighbouring herd is blocked without a caller
  distance; negative - a herd outside the radius can sell.

### SW-16 - No swine market-readiness or late-sale gate (Medium)
- Evidence: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` computes
  `IMMATURE_BATCH` and `lateSaleFeedWaste` only in the `broiler` branch;
  `applyLateSaleDiscountCents` is therefore never triggered for swine. The live
  cull/auction outlets accept any swine weight (they quote from herd average or
  the species default), so "sell at 140 kg and about 120 days, not too early and
  not too late" is not enforced or priced for swine.
- Impact: an agent can sell a herd carrying newborn piglets at the 140 kg herd
  average, and holding a swine batch past its market window carries no feed-waste
  discount.
- Fix: extend the maturity/late computation in `livestockSaleGate` to growth
  species (or swine specifically) using `COHORT_MARKET_WEIGHT_KG.swine` and
  `COHORT_DAYS_TO_MARKET.swine`; apply the existing late-sale discount on the
  live and processor outlets.
- Regression: positive - a swine herd held past 120 days gets `lateSaleFeedWaste`
  and the 5% haircut; negative - an on-time 140 kg herd is unchanged.

### SW-17 - Housing guide cost per head-day is advisory only (Low)
- Evidence: `src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX` publishes
  `housingCostCentsPerHeadDay` (confinement 2, freestall 3, pen/brooder 1), but
  the field has no consumer outside the matrix definition; no tick or tool posts
  that cost. Swine confined housing therefore carries no ventilation/heating
  charge, which flatters the already-negative swine economics.
- Fix: charge the housing cost in the Night tick (or document the matrix as a
  reference table only and remove the unused field).
- Regression: positive - a confined swine herd posts 2 cents/head/day; negative -
  a pasture herd posts zero.

### SW-15 - Manure handling wage is swine-only (Low)
- Evidence: `src/farmbench/engine/livestock-tick.ts` posts
  `MANURE_HANDLING_CENTS_PER_HEAD_DAY * head` only for `herd.speciesId === 'swine'`
  (1 cent/head/day); no other species pays it. It is documented in
  `livestock-constants.ts` as "a large swine herd carries its own byproduct
  cost", but it is an asymmetric charge in a one-season comparison.
- Fix: apply the handling charge uniformly by species manure volume, or
  document the asymmetry in the catalog/economic reference.
- Regression: positive - the charge scales with manure kg for every species;
  negative - a zero-manure herd pays nothing.
