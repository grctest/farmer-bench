# Layer hen - findings and fixes

21 findings: **1 High, 9 Medium, 11 Low**. All are source-verified in the current tree; none
was runtime-probed. No source, test, catalog, configuration or `lat.md/` file was modified.

Severity key: Critical = core-loop blocker / state corruption / harness crash / money mint;
High = advertised capability dead, materially misleading, economically exploitable or major
compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low =
localized schema/document/helper drift.

---

## LH-F1 - High - Natural HPAI never produces the control zone, depopulation or indemnity

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/engine/livestock-disease.ts:30,305-337` draws HPAI at 0.001/yr
  under realism (`livestock-tick.ts:1167` passes `poultryHpaiDrawEnabled: true`) and writes
  only `disease: { pathogen: 'high_path_ai', severity: 0.6, daysRemaining: 14, quarantined: true }`.
  `livestock-disease.ts:210-271` decrements `daysRemaining` and deletes the disease at zero.
  `controlZoneMiles` is written only by `orderStandstill` (`livestock-reportable.ts:197-265`),
  reached only from `manage_livestock action=report_disease`
  (`registry-livestock-followups.ts:~470-534`). `depopulationPlan`
  (`livestock-reportable.ts:325-377`) requires that standstill and is called only from the
  explicit `depopulate` action (`registry-livestock-followups.ts:552-685`). The zone is read
  from the index herd (`livestock-sale-gate.ts:593-602`) and disappears when the herd is
  spliced at zero head (`followups.ts:601-606`).
- **What is wrong:** a naturally infected flock recovers from HPAI like a respiratory cold:
  no standstill order, no 6.2-mile zone for neighbours, no depopulation requirement and no
  indemnity. The prompt's defining catastrophe only exists if the agent volunteers to report
  it and then volunteers to depopulate. A neighbouring flock is not blocked by the natural
  outbreak.
- **Fix:** in `advanceHerdForTick`/`advanceHerdDisease` (`livestock-disease.ts`), when a
  poultry herd newly draws `high_path_ai`, call `orderStandstill(herd, {pathogen:
  'high_path_ai'})` and persist a depopulation-required marker; make poultry HPAI terminal
  (do not clear at `daysRemaining <= 0`) or auto-plan depopulation; persist the control zone
  at farm level (`ExtendedSystemsState`) so it survives removal of the index herd.
- **Regression scenarios:** positive - a seeded natural HPAI infection yields
  `CONTROL_ZONE_BLOCK` for a neighbouring poultry flock and a depopulation indemnity of 50%
  of removed book value; negative - a `respiratory` infection creates no zone and clears
  normally.

## LH-F2 - Medium - `layerFeedIndex` has no live caller

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/engine/livestock-ration.ts:1232-1241` defines the seasonal
  index; its only import/use is `src/farmbench/engine/grazing.ts:15,974` inside
  `runHousingPairFixture` (`grazing.ts:937`), which has no live caller.
- **What is wrong:** the advertised seasonal layer feed-cost modulation never reaches a live
  feed purchase or ration charge.
- **Fix:** consume `layerFeedIndex` in the layer feed price (purchase or daily ration cost)
  in `grazing.ts`/`registry-livestock.ts`, or delete it and mark it advisory.
- **Regression scenarios:** positive - on a winter day the layer feed charge is 6% above the
  unanchored value; negative - day 200 is unchanged.

## LH-F3 - Medium - Manual egg collection ignores an active withdrawal

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/tools/livestock/registry-livestock.ts:1532-1543` books an egg
  lot with no withdrawal check (only milk checks at `1624-1648`); the species chore refuses
  during withdrawal (`engine/species-husbandry.ts:366-379`). Sale is later blocked by
  `registry-livestock-sales.ts:777-795`, but the lot becomes saleable when the withdrawal
  lapses.
- **What is wrong:** eggs from a medicated flock are stored and sold after the withdrawal
  clock expires instead of being discarded, unlike milk. The two collection paths disagree.
- **Fix:** apply `checkLivestockSaleAllowed` before the egg draw in `collectLivestock`, or
  stamp the lot with a permanent medicated hold that no clock clears.
- **Regression scenarios:** positive - collect during withdrawal returns
  `WITHDRAWAL_BLOCKED`; negative - collect after the withdrawal completes succeeds.

## LH-F4 - Medium - Egg quality and range premium are resolved herd-wide, not per lot

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:259-307`
  (`eggShellQualityMultiplier` takes the worst of every egg lot plus the live flock average),
  `720-740` (`eggHousingPremiumMultiplier` called with one `eggSourceHerd` = first resolvable
  lot origin, else `welfareHerds[0]`), `1226-1245` (the stage multiplier applies to the whole
  sale). Automated lots carry `AUTO-EGG` origins (`engine/automation-effects.ts:276-280`),
  which never resolve to a herd.
- **What is wrong:** one B or confined lot can discount every A/range lot in the same
  sale; a range flock's automated eggs can lose the premium because another herd is first.
- **Fix:** compute shell and housing stages per lot from that lot's persisted origin and
  grade, or refuse mixed-quality sales; make the automation record a resolvable herd id (or
  a per-lot housing stamp).
- **Regression scenarios:** positive - a sale of a range lot and a confinement lot prices
  each at its own premium; negative - one B lot does not discount a companion A lot.

## LH-F5 - Medium - Hatchery placement does not advance the layer herd age clock

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/engine/poultry.ts:507-517` stamps `daysSinceBirth` and
  `avgWeightKg` only for broilers. `cullClassForHerd` reads `herd.daysSinceBirth` for layers
  (`engine/livestock-cohorts.ts:1537-1548`). `assertPoultryState` checks the age stamp only
  for broilers (`state/invariants-livestock.ts:498-512`).
- **What is wrong:** a hatchery-placed layer cohort inherits the flock's old age, so a young
  cohort can be classified spent (or an old one under-classified), and the growth/ration
  readouts do not reflect the new cohort.
- **Fix:** stamp layer placement age and weight (as broilers do) or make the cull classifier
  read the oldest/youngest batch placement; extend `assertPoultryState` to layers.
- **Regression scenarios:** positive - placing chicks on a 400-day flock does not classify
  the new cohort as spent; negative - an unplaced old flock still culls at 400 days.

## LH-F6 - Medium - `placeChicks` can exceed the 1,500-head species cap when a facility is bound

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/engine/poultry.ts:481-495`: the species cap is checked only in
  the `housing === undefined` branch; with a bound structure only
  `checkHousingCapacity` (structure capacity) runs. `buyLivestock` checks the species cap
  first (`registry-livestock-sales.ts:1884-1897`).
- **What is wrong:** a structure with a large `capacityHead` lets hatchery placement push the
  flock past the published 1,500 cap, and no invariant rejects the resulting state.
- **Fix:** check `herd.head + batch.hatched > HERD_HOUSING_CAPS[herd.speciesId]`
  unconditionally before placement, mirroring `buyLivestock`.
- **Regression scenarios:** positive - placing into a 2,000-head structure refuses once the
  flock would exceed 1,500; negative - 1,400 head is accepted.

## LH-F7 - Medium - Housing matrix rows have no live consumer

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/engine/housing.ts:131-301`. Consumers found:
  `livestock-welfare.ts:117` (`welfareHousingPoints`), `housing.ts:174-180` (facility
  defaults) and `eggPremiumMultiplierFor` (`299-301`). No consumer exists for
  `housingCostCentsPerHeadDay`, `feedMultiplier`, `diseaseMortalityPerDay`,
  `predationTakeSharePerNight` or `nightHealthBonus`; equivalent behaviour uses separate
  constants (`RANGE_HEALTH_BONUS`, `FOX_RAID_TAKE_SHARE`, `CONFINED_OUTBREAK_MORTALITY_PER_DAY`).
- **What is wrong:** confinement is never charged its published 2 cents/head-day, and the
  matrix is not the authority it claims to be - the same numbers are duplicated elsewhere.
- **Fix:** charge `housingCostCentsPerHeadDay` in the daily tick (or delete the field), and
  read feed/predation/health from the matrix instead of duplicate constants.
- **Regression scenarios:** positive - a confined layer flock pays its published per-head-day
  cost; negative - a range flock pays none.

## LH-F8 - Medium - Spent-hen floor inverts the price signal and the live outlets disagree

- **Evidence class:** source-derived from source.
- **Evidence:** `engine/livestock-breeding.ts:113-164`: layer default cull value = 2 kg x 75
  cents/kg x condition factor (0.8 at condition 3) = 120 cents. `registry-livestock.ts:2781-2793`
  applies the 150-cent catalog floor only when `cullClass === 'spent_hen'`. `markets.ts:1709-1711`
  pays the flat catalog `spent-hens` price for layers at `send_to_processing`.
- **What is wrong:** a prime young hen can sell for 120 cents while a spent hen is guaranteed
  150; the processor pays 150 to everyone. The quality ladder is inverted and the outlets
  do not share one authority.
- **Fix:** one layer live-price authority: apply the floor to every class or set the prime
  price above it, and reuse `cullQuoteForHerd` at `send_to_processing`.
- **Regression scenarios:** positive - prime > spent at every outlet; negative - a caller
  price/class cannot raise the quote.

## LH-F9 - Medium - No natural photoperiod seasonality; `daysToMolt` cannot signal molt

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/engine/poultry.ts:531-579` (light only via the tool),
  `641-720` (lay factor from the batch photoperiod and molt stamp),
  `1003-1057` (`daysToMolt` = 0 whenever a laying batch exists, even during molt recovery).
  No seasonal day-length term reaches poultry.
- **What is wrong:** the "photoperiod drop pushes the flock into molt" reality does not
  exist: a flock never molts or slows from the season, and the published `daysToMolt` field
  cannot tell the agent when molt is due.
- **Fix:** derive natural photoperiod from the clock day (the `chill-photoperiod` module
  already computes day length) when no light program is set, and compute `daysToMolt` from
  the age/productive curve; keep the management override.
- **Regression scenarios:** positive - winter short days reduce lay; negative - a 16-hour
  light program restores it.

## LH-F20 - Medium - Egg and spent-hen inventory is stranded after the last herd is removed

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/tools/registry/animal-care.ts:250-255` deletes a herd at zero
  head. `src/farmbench/tools/registry.ts:1041-1078` hides `sell_product` when the livestock
  domain is inactive unless value-added inventory exists; `activeDomains`
  (`engine/active-domains.ts:11-35`) keys the livestock domain on `state.livestock.length > 0`.
- **What is wrong:** after processing or depopulating the last bird, egg and spent-hen lots
  in inventory cannot be sold (no herd, not value-added), so the season's product is lost.
- **Fix:** admit `sell_product`/processing whenever livestock-product inventory exists, not
  only when a herd or value-added inventory exists.
- **Regression scenarios:** positive - after depopulating the last flock, the spent-hen and
  egg lots still sell; negative - a crop-only farm with no such lots keeps the tool hidden.

## LH-F10 - Low - `expectedPlacementDays` reports the hatch day, not placement

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/engine/poultry.ts:386`.
- **What is wrong:** the field name promises placement but returns `day + 21`; for layers
  placement is `day + 21 + 126`.
- **Fix:** return the full placement day for layers (and the grow-out day for broilers) or
  rename the field to `expectedHatchDays` in `PoultryResult` and every caller.
- **Regression scenarios:** positive - a layer set on day 1 reports 147; negative - the
  hatch itself still happens at 21.

## LH-F11 - Low - The warm egg cold-chain branch is unreachable for ordinary egg lots

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/engine/species-husbandry.ts:1039-1051` tests
  `storageQuality.holdingTempC`; the egg collect path writes only `storedYearIndex`/
  `storedDay` (`registry-livestock.ts:2007-2010`), and the automation lot writes only those
  too (`automation-effects.ts:294-297`). `holdingTempC` is written by crop/storage paths
  (`crop-quality.ts`, `registry/storage.ts`), not by eggs.
- **What is wrong:** eggs default to the 7 C safe temperature, so the 7/14-day warm spoilage
  rules never fire unless an unrelated storage tool stamped the lot.
- **Fix:** stamp the actual holding temperature on egg lots (coop ambient or a bound cooler),
  or treat an absent stamp as warm when no cold storage exists.
- **Regression scenarios:** positive - eggs left warm 8 days step to B; negative -
  cold-stored eggs stay A until 21 days.

## LH-F12 - Low - Poultry heat sensitivity is not differentiated from cattle

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/engine/livestock-ration.ts:994-1002` (the only species term,
  `SPECIES_HEAT_RECOVERY_SHARE.layer = 0.35`), `1121-1167` (species-blind bands),
  `livestock-tick.ts:254-281` (same bands for every species).
- **What is wrong:** the prompt's "poultry is more heat-sensitive than cattle" is only
  represented by a smaller recovery share when shelter/shorn relief applies; on open ground
  a hen and a cow lose intake at the same THI.
- **Fix:** add a per-species heat-band or intake multiplier consumed by
  `thermalBandsForDay`/`heatFactorForHerd`.
- **Regression scenarios:** positive - at the same THI a layer loses more intake than a cow;
  negative - sheep unchanged.

## LH-F13 - Low - Unregistered layer flocks never age-decline

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/engine/livestock-tick-helpers.ts:369-372` returns
  `layerCycle: null` when `poultryCycle === undefined`; `566-578` then uses the flat
  `dailyProductUnitsPerHead`.
- **What is wrong:** the opt-in lifecycle is the only path that carries the age/light/molt
  curve; a flock that never registers lays the pullet rate forever.
- **Fix:** derive a default age factor from the herd age when no cycle is registered, or
  publish an explicit "curve inactive" state in the observation.
- **Regression scenarios:** positive - a 500-day unregistered flock lays less than a pullet;
  negative - a fresh flock is unchanged.

## LH-F14 - Low - The ration card is enforced only when a feed-lot seam exists

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/engine/livestock-husbandry.ts:249-270` returns the unmanaged
  branch early; all ration completeness is inside `if (feedLot?.components !== undefined)`
  (`279-371`).
- **What is wrong:** an agent that never records a ration gets no substitute penalty even
  though `SPECIES_RATIONS.layer` exists.
- **Fix:** evaluate the ration from the reserve's product id when no feed-lot seam is
  recorded, or publish an explicit `RATION_NOT_RECORDED` observation.
- **Regression scenarios:** positive - a grain-only flock with no seam still shows the
  substitute penalty; negative - a complete ration is unchanged.

## LH-F15 - Low - `ALREADY_CONTAINED` is returned for an already-registered poultry cycle

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/engine/poultry.ts:164-166`.
- **What is wrong:** the code reads like a placement error, not "already registered"; the
  tool forwards it unchanged (`tools/registry/poultry.ts:161-167`).
- **Fix:** return `ALREADY_REGISTERED` from `registerPoultryCycle` and update the callers and
  documentation.
- **Regression scenarios:** positive - a second register returns `ALREADY_REGISTERED`;
  negative - a fresh herd returns OK.

## LH-F16 - Low - An unknown `housingId` is silently ignored on purchase

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:1874-1881`
  resolves the structure; `2234` binds it only when found; no error is returned. The
  `facilityId` path, by contrast, rejects unknown ids (`2039-2054`).
- **What is wrong:** a typo silently buys birds into no structure; post-hoc discovery only.
- **Fix:** return `UNKNOWN_ID` when a non-empty `housingId` does not resolve, before cash moves.
- **Regression scenarios:** positive - a bogus housing id rejects without a ledger change;
  negative - a valid id binds.

## LH-F17 - Low - No minimum layer flock size while the catalog advertises 60 starter

- **Evidence class:** source-verified.
- **Evidence:** `HERD_MIN_CAPACITY_CAPS` (`registry-livestock-sales.ts:1653-1658`) has no
  `layer` entry; `starter_head: 60` (`animals.json:8`) is only a guide read at
  `tools/livestock/livestock.ts:54`.
- **What is wrong:** one hen can be bought even though the catalog advertises a 60-head
  starter, so "starter" has no contractual meaning.
- **Fix:** either add `layer: 60` to the minimum map or state in the catalog/animals README
  that `starter_head` is a soft guide (and keep the guide value).
- **Regression scenarios:** positive - buying 1 layer is refused with
  `BATCH_BELOW_MINIMUM` if the minimum is adopted; negative - 60 is accepted.

## LH-F18 - Low - No invariant enforces herd head against the species housing cap

- **Evidence class:** source-verified.
- **Evidence:** `HERD_HOUSING_CAPS` is not read by `state/invariants-livestock.ts`
  (`assertLivestock` checks reserves, health, sows, etc.); `placeChicks` can exceed it
  (LH-F6).
- **What is wrong:** an over-cap herd (hand-edited or placed) passes validation; only the
  density penalty notices it.
- **Fix:** add `herd.head <= HERD_HOUSING_CAPS[speciesId]` to `assertLivestock`.
- **Regression scenarios:** positive - a 1,600-head layer herd fails the invariant; negative
  - 1,500 passes.

## LH-F19 - Low - No `coop` housing kind for the catalog's `coop + range`

- **Evidence class:** source-verified.
- **Evidence:** `engine/housing.ts:19-36` (`freerange|pasture|confinement|freestall|brooder|pen`);
  `animals.json:9` advertises `coop + range`.
- **What is wrong:** the catalog's housing string is not representable; a layer "coop" has to
  be modelled as freerange or confinement with different welfare/premium outcomes.
- **Fix:** add a `coop` housing row (mapping to confined shelter with range access) or a
  catalog note mapping "coop + range" to `freerange`, and keep `assertHousingInvariants` in sync.
- **Regression scenarios:** positive - a coop structure exists and pays the range premium
  when it has range; negative - unknown kinds are still rejected.

## LH-F21 - Low - Layer manure handling is not charged the published per-head wage

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/engine/livestock-tick.ts:1689-1714`: the
  `MANURE_HANDLING_CENTS_PER_HEAD_DAY` ledger entry is posted only for `swine`.
- **What is wrong:** the same published handling cost is real for a large layer flock but
  never charged, so layer byproduct economics are overstated relative to swine.
- **Fix:** apply the published per-head handling wage to layer manure (or document the
  swine-only scope beside the constant).
- **Regression scenarios:** positive - a 1,000-hen flock posts 1,000 cents per Night;
  negative - a zero-head herd posts nothing.
