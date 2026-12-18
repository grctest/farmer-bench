# Findings and fixes - swine

Severity-ranked, source-first findings. Evidence class for every finding below:
**source-verified** (current `src/farmbench/**` read in this session); catalog values are
**committed-artifact**. No runtime probe was authorized. Prior swine reports are **historical**.

## Resolved since prior audit

| Prior finding | Status now | Current evidence |
|---|---|---|
| Prior SW-01 - disposal compounding is one-shot per death movement | **Resolved** | `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` now keys settlement per movement **and per Night** (`${disposalSettlementKey(...)}@${clockOrdinal}`) and persists keys in `disposalCompoundedMovementIds`, so an undisposed carcass compounds every night as `daysLate` grows, up to `DISPOSAL_COMPOUND_CAP_CENTS`, while a Night re-run is idempotent. It also records a neighbour complaint and can seed disease from `disposal.avian`. |
| Prior SW-02 - pen-cleaning overdue is feedlot-only | **Resolved** | `src/farmbench/engine/care.ts#penCleaningDueDays` has no species guard; it reads `daysSinceBedding` against `PEN_CLEANING_INTERVAL_DAYS` (7) for every species, and `careStatus` publishes `pen_cleaning_due` for swine. |
| Prior SW-03 - no swine animal fire consequence | **Resolved** | `src/farmbench/engine/species-husbandry.ts#seedHerdIncidentsFromEvents` includes `swine` in `HERD_INCIDENT_SPECIES`, seeds one incident per exposed herd from Night fire events / open barn-fire incidents under the 0.4 draw, and `advanceHerdIncidentsNight` debits health, condition and feed until paid cleanup. |
| Prior README claim - sow gestation and piglet creep/cold-wet are wired | **Partially open** | They are reachable (`advanceHerdGestation`, `assessCreepZone`, `assessColdWetNewborn`), but the creep loss is mis-sized and repeated (SW-01, SW-02 below). Reachability alone is not a correct consequence. |

---

## SW-01 (High) - Creep-zone loss is sized by the whole herd, not the litter, and the welfare readout disagrees with the tick

- **Where**: `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (creep block:
  `const pigletHead = newbornHeadFor(herd, herd.head)` then
  `assessCreepZone(herd.creepZoneWarmed === true, pigletHead)`);
  `src/farmbench/engine/livestock-husbandry.ts#newbornHeadFor`;
  `src/farmbench/engine/livestock-ration.ts#assessCreepZone`;
  `src/farmbench/engine/livestock-welfare.ts#herdWelfare` (creep adequacy).
- **Caller chain**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` ->
  `herdDiscipline({ calvedSwine: calved && species==='swine' })` -> creep block. The call runs
  **before** `recordHerdBirth`, so on the farrow Night `herd.colostrum.newborns` is still the
  prior value (absent on a first farrow) and `newbornHeadFor(herd, herd.head)` returns
  `herd.head` (up to 100).
- **Persisted before -> after**: a 100-head swine herd with `creepZoneWarmed` unset and a 10-pig
  farrow: `head 100 -> 100 - min(100, ceil(100*0.25)) - mortality + 10 = 85 - mortality + ...`;
  the creep leg removes **25 head** for a 10-pig litter (`healthPct` also -1). With
  `creepZoneWarmed: true`, no head is removed.
- **Ledger/NAV effect**: the 25 head vanish from `HerdState.head` without a death movement or a
  value write-off at the creep step; `valueCents` is unchanged until later settlement, so NAV
  initially stays high on a smaller herd and the loss surfaces through the next NAV/head scaling
  (`zone-observability.ts#livestockNavValueCents`) or sale. No ledger entry is posted for the
  loss.
- **Why it is a finding**: `assessCreepZone` is documented as piglet loss ("chilled piglets
  crushed and starved"), but the cohort passed is the whole herd. Additionally
  `herdWelfare` treats an unset creep zone as adequate for confinement housing
  (`creepAdequate = !defaultCreepZoneWarmed || herd.creepZoneWarmed !== false`, and confinement's
  default is `true`), while the tick requires `=== true` - so the status says the creep zone is
  fine while the farrow kills.
- **Severity**: High (default state triggers it on the first farrow; loss is 25% of the herd cap).
- **Proposed fix**: (1) pass the actual litter into `herdDiscipline` (`newbornLitter:
  Math.max(1, birthGain)` from `advanceHerdForTick`, which already has `gestation`), and use it as
  the creep cohort; (2) keep `newbornHeadFor`'s fallback at 1 for non-farrow callers; (3) resolve
  creep warmth through one authority in both tick and welfare - e.g.
  `herd.creepZoneWarmed ?? housingFacilityDefaults(housingKind).creepZoneWarmed` - or make
  undefined cold in both; (4) publish a pre-farrow alert when a bred sow herd's resolved creep
  zone is cold, naming `manage_livestock action=microclimate creepZoneWarmed=true` (2,000 c).
- **Positive regression**: `buy_livestock {species:'swine', head:10}`,
  `manage_livestock {action:'microclimate', herdId, creepZoneWarmed:true}`,
  `manage_livestock {action:'breed', herdId}`, advance 114 nights: head rises by exactly 10,
  no `CREEP_CHILLED` notice, `get_herd_status` shows no cold-wet risk.
- **Negative regression**: same without `microclimate`: the farrow Night removes at most
  `ceil(litter*0.25)` head (2-3 for 10), never `ceil(herd.head*0.25)`, and a
  `CREEP_CHILLED` notice names the herd. Assert `head_after >= head_before - 3 + 10`.

## SW-02 (Critical) - Manual birth tools reset the dam's age, which re-opens a nightly creep/cold-wet loss loop; `assist_birth` mints one head instead of the litter

- **Where**: `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#parturitionLivestock`
  (`daysSinceBirth: 0`), `#assistBirthLivestock` (`daysSinceBirth: 0`, `head + 1`,
  `newbornHead: 1`); the loop runs in `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`
  (`creepDue` = `calvedSwine || daysSinceBirth <= 21`; cold-wet `newborn` = `calved ||
  daysSinceBirth <= 7`); natural farrow keeps dam age in
  `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` (documented: "calving never
  rewrites the dam's daysSinceBirth").
- **Caller chain**: `manage_livestock {action:'parturition'|'assist_birth'}` ->
  `manageLivestockHusbandry` -> handler writes `daysSinceBirth: 0` ->
  next Night `advanceHerdForTick` -> `herdDiscipline` sees `daysSinceBirth <= 21` ->
  `assessCreepZone(...)`/`assessColdWetNewborn(...)` every Night.
- **Persisted before -> after**: dam `daysSinceBirth 250 -> 0`; `newbornHead = litter`;
  `colostrum.newborns = 10`. For up to 21 Nights (while any management seam exists; a fed herd
  always has `feedLot`), a cold creep zone removes `ceil(min(head,10)*0.25) = 3` head per Night
  (~63 head), and the cold-wet leg removes up to 3 head per Night for the first 7 Nights. The
  dam's age stays 0 and grows only 1/day, so breeding is age-gated for ~240 days and
  `weightAtAgeKg('swine', age)` reads as neonatal if `avgWeightKg` is ever absent.
- **Ledger/NAV effect**: repeated head losses with no death movement or value write-off at the
  creep/cold-wet step; the herd may be emptied while `valueCents` is still positive, and NAV only
  corrects on the next scaled read or sale. `assist_birth` additionally books a vet fee for a
  1-head "litter" against the 10-head natural litter, silently losing 9 piglets.
- **Severity**: Critical - a normal paid action plus the default cold creep state can remove most
  of the herd over three weeks, and the dam clock is corrupted.
- **Proposed fix**: never write `daysSinceBirth` on the dam from a birth action; keep the birth
  stamp (`lastFarrowing*`, `colostrum.lastBirth*`) and `newbornHead` as the neonatal authority
  (as `advanceHerdGestation` already does). Make `assist_birth` produce the same litter as the
  natural path (`REPRODUCTION_CURVES[breeding.species].litterSize`, minus a documented
  complication loss), and stamp `lastFarrowingYearIndex/Day` on every farrow path. Cap the
  creep/cold-wet cohort at the current `newbornHead` (or litter) and expire it with the
  colostrum window.
- **Positive regression**: bred sow herd, `manage_livestock {action:'parturition', herdId}`:
  head += 10, `daysSinceBirth` unchanged (still >= 240), `lastFarrowingDay` stamped,
  `colostrum.newborns = 10`; over the next 21 Nights with a cold creep zone, total creep loss is
  bounded by the litter (<= 3), not per-night compounding.
- **Negative regression**: same with `creepZoneWarmed:false`: assert cumulative head loss over
  21 Nights <= 3 and that `daysSinceBirth` never decreases.

## SW-03 (Medium) - Processed pork lots lose their carried welfare score at sale

- **Where**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  (`processedWelfareScores` only when `productId === 'meat-chicken'`;
  `welfareScore` falls back to `null` when no live herd remains).
- **Caller chain**: `process_livestock` (writes `processingQuality.welfareScore` on the pork
  lot) -> `sell_product {product:'pork'}` -> `settlementStageMultiplier` uses
  `welfareMultiplier`.
- **Persisted before -> after**: the lot keeps `processingQuality.welfareScore = 40`, but the
  sale computes `welfareMultiplier = 1` after the herd is fully processed. If another swine
  herd exists, its score (e.g. 90 -> 1.057) prices the lot instead. No state changes; the
  ledger proceeds differ by up to ~16%.
- **Ledger/NAV effect**: cash/receivable proceeds are higher than the lot's own welfare truth
  (or lower when an unrelated sick herd exists); book value removal is unchanged, so NAV moves
  by the price difference.
- **Severity**: Medium (a weaker outlet recovers a premium the processing snapshot denied).
- **Proposed fix**: compute `processedWelfareScores` for every product whose lots carry
  `processingQuality`, and prefer the worst carried score of the lots actually sold over live
  herds (meat-chicken already does this).
- **Positive regression**: process a pork lot from a herd at welfare 40, fully remove the herd,
  `sell_product {product:'pork', qty:...}`: assert `welfareScore === 40` and
  `welfareMultiplier === welfarePremiumMultiplier(40)`.
- **Negative regression**: same lot plus an unrelated swine herd at welfare 95: assert the sale
  still uses 40, not 95.

## SW-04 (Medium) - Water `test` writes caller nitrate/salinity as truth and `treat` charges without changing water quality

- **Where**: `src/farmbench/tools/livestock/registry-livestock.ts#waterLivestock`
  (`waterAction === 'test'`: `nitratePpm = numberArg(input,'nitratePpm',12)`,
  `salinityPpt = numberArg(input,'salinityPpt',0.4)`, then `waterQuality: {qualityScore, ...}`);
  `waterAction === 'treat'`: posts the ledger and returns state with no `waterQuality` change.
- **Caller chain**: `manage_livestock {action:'water', waterAction:'test'|'treat'}` ->
  `waterLivestock`. The persisted quality is read by
  `livestock-tick-helpers.ts#drinkableWaterShare` and `#herdSufficiency`.
- **Persisted before -> after**: `waterQuality.nitratePpm 80 -> 0` (caller value),
  `qualityScore low -> 1`; or `treat`: no field changes, cash `-max(1,200, 12*head)`.
- **Ledger/NAV effect**: test posts the 750 c lab fee; treat posts a utilities charge with no
  benefit. A caller can pay once to erase a real water penalty, or repeatedly pay for nothing.
- **Severity**: Medium (caller-supplied truth and a paid no-op on a survival path).
- **Proposed fix**: derive the lab result from persisted water state or a seeded draw over the
  true supply, echo caller `nitratePpm`/`salinityPpt` as ignored, and make `treat` actually clear
  or reduce the persisted nitrate/quality debit with a bounded, once-per-phase effect.
- **Positive regression**: `manage_livestock {action:'water', waterAction:'test', herdId,
  nitratePpm:0, salinityPpt:0}` on a herd whose persisted supply is unsafe must not raise
  `qualityScore`; `waterAction:'treat'` must change `waterQuality` (e.g. nitrate drops) and post
  the cost once.
- **Negative regression**: test with a genuinely safe supply reports safe; a second `treat` in
  the same phase is refused (`PRECONDITION_FAILED`) without a second charge.

## SW-05 (Medium) - `remove_manure` prices handling from caller `storageDays`, not from the mass it removes

- **Where**: `src/farmbench/tools/livestock/registry-livestock.ts#removeManureLivestock`
  (`storageDays` from input, clamped 1..180, default 30; `manureHandlingEconomics({head,
  storageDays, ...})`; `removedKg = min(availableKg, econ.manureKg)`; `costCents =
  econ.handlingCostCents`).
- **Caller chain**: `manage_livestock {action:'remove_manure', herdId, storageDays?}` ->
  `removeManureLivestock` -> `grazing.ts#manureHandlingEconomics`.
- **Persisted before -> after**: 100 swine with 150 kg stored (one day) and default
  `storageDays:30`: `manureKg 150 -> 0`, cash `-cost(4500 kg)` (equipment+haul+labour for
  4,500 kg). With `storageDays:180` on the same 150 kg, the charge is 12x larger; with
  `storageDays:1` on 4,500 kg stored, the charge is 30x smaller.
- **Ledger/NAV effect**: the contractor expense and cash debit are caller-shaped; the stored
  mass is correctly cleared. The ledger stays balanced but the price is not engine-derived.
- **Severity**: Medium (caller controls its own cost on a paid upkeep action).
- **Proposed fix**: price from `removedKg` (or `min(availableKg, econ.manureKg)`) rather than
  the caller horizon; keep `storageDays` only as an estimate echoed with `ignoredArgs` when it
  cannot change the charge, and cap the removal at the available mass as now.
- **Positive regression**: 100 swine, one day of manure: `remove_manure {storageDays:30}` costs
  the same as `{storageDays:1}` for the same 150 kg removed.
- **Negative regression**: `remove_manure` with an empty pool returns INSUFFICIENT_INVENTORY and
  posts nothing.

## SW-06 (Medium) - The two live-head cull outlets disagree on welfare and procedure pricing

- **Where**: `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` (`cull_livestock`:
  `defaultCullPriceCentsPerHead` x `transport.payoutMultiplier`, no welfare/procedure
  multiplier, no swine carcass grade) vs
  `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`
  (`welfarePremiumMultiplier(welfareScore)` and `procedureSaleMultiplier`).
- **Caller chain**: `cull_livestock` and `manage_livestock {action:'sell'}` both call
  `liveHeadSaleGateBlock` first, then settle differently.
- **Persisted before -> after**: same herd, same head: `sell` pays
  `cullPrice x welfareMultiplier x procedureMultiplier`; `cull_livestock` pays
  `cullPrice x transportPayout`. At welfare 30 vs 90, the difference is roughly 0.96 vs 1.057
  (about 10%), before procedure history (0.97-1.03).
- **Ledger/NAV effect**: cash proceeds differ between outlets for identical animals; the
  weaker outlet realizes more than the welfare truth.
- **Severity**: Medium (a weaker buyer path bypasses a priced signal).
- **Proposed fix**: route `cull_livestock` through the same `cullQuoteForHerd` +
  welfare/procedure multiplier (and pork grade where it mints pork), or document and expose why
  the economic-cull channel is exempt; keep the transport adjustment on both.
- **Positive regression**: low-welfare herd (welfare 30): `cull_livestock` net ==
  `manage_livestock sell` net for the same head (within the shared settlement), and both
  receipts publish the multiplier.
- **Negative regression**: healthy herd (welfare 90) keeps its premium on both outlets.

## SW-07 (Medium) - `processor_delivery` accepts unweighed swine at zero weight bounds and does not book future slots, while `send_to_processing` refuses and books

- **Where**: `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`
  (`processor_delivery`): `goalWeight = herd.avgWeightKg ?? 0`;
  `processorWeightBounds(animalSpec, goalWeight)` without the market weight -> 0/0 bounds;
  `processorDeliveryAcceptance(... avgWeightKg: goalWeight ...)`;
  `auctionBookValueCentsPerHead` falls back to `DEFAULT_CULL_WEIGHT_KG.swine` (100).
  Compare `src/farmbench/tools/registry/markets.ts` `send_to_processing`, which refuses when
  `avgWeightKg <= 0` for swine/feedlot/broiler and books `withProcessorSlotBooking`.
- **Caller chain**: `manage_livestock {action:'processor_delivery'}` (not advertised in
  `MANAGE_LIVESTOCK_ACTIONS`) -> `manageLivestockDepth`.
- **Persisted before -> after**: unweighed swine `avgWeightKg undefined`: delivery accepted,
  head removed, receivable booked from the 100 kg default, `processorSlotLedger` untouched when
  the assigned slot is a future day. With `send_to_processing` the same call returns
  VALIDATION_ERROR naming `manage_herd_work action:run_weigh_session`.
- **Ledger/NAV effect**: a receivable is booked from a default weight (not persisted truth),
  and multiple same-day calls can overbook the same future slot day because
  `withProcessorSlotBooking` is only called when `slot.slotDay === today`.
- **Severity**: Medium (two outlets disagree and capacity can be oversold).
- **Proposed fix**: pass `COHORT_MARKET_WEIGHT_KG[herd.speciesId]` into `processorWeightBounds`
  and refuse unweighed carcass species like the other outlet; persist the booking for the
  assigned slot day (keyed by `processorSlotLedgerKey`) regardless of whether it is today.
- **Positive regression**: unweighed swine at both outlets: both refuse with the weigh-session
  enabling tool and leave head/cash unchanged.
- **Negative regression**: weighed swine, two deliveries of 40 head with 60-head daily capacity:
  the second returns NO_DELIVERY_SLOT or books a distinct day; `processorSlotLedger` records both.

## SW-08 (Medium) - Sow/nursery role resolution has no live caller, and `sowHead` is write-only

- **Where**: `src/farmbench/engine/calibrated-livestock.ts#livestockRoleForHerd` (no callers
  outside its module); `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`
  (`sowHeadForPurchase = breedingSpecies === 'sow' ? min(MAX_SOW_HEAD, head) : undefined`);
  `src/farmbench/engine/livestock-growth.ts#weanedSaleProductId`/`#weanedHeadPremiumCents`
  call `resolveLivestockRoleBaseline(herd.speciesId)`, which collapses any swine herd to
  `swine_finish`; `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` only
  checks `sowHead` 0..8.
- **Caller chain**: `buy_livestock` writes `sowHead`; `process_livestock product=piglet`
  calls `weanedSaleProductId(herd.speciesId)`; nothing reads `sowHead`.
- **Persisted before -> after**: buying 100 market hogs writes `sowHead: 8`; culling/selling
  90 head leaves `sowHead: 8` on a 10-head herd; a sow herd can still process `piglet` lots and
  earn `weanedPremiumCents` (7 kg x head x 20 c). Invariant accepts `sowHead > head`.
- **Ledger/NAV effect**: the piglet premium is minted for head that was not a weaned litter,
  and the catalog's 0-8 sow band prices nothing.
- **Severity**: Medium (published role semantics are not implemented; piglet premium can be
  minted from non-litter head).
- **Proposed fix**: make sow identity an explicit purchase/role input (or derive it from an
  actual farrow), decrement it proportionally when head leaves (`apportionHead`), enforce
  `sowHead <= head`, and pass the herd (not just `speciesId`) into
  `weanedSaleProductId`/`weanedHeadPremiumCents` so `livestockRoleForHerd` is live.
- **Positive regression**: `buy_livestock {species:'swine', head:100}` with no sow role:
  `sowHead` absent/0; `process_livestock {product:'piglet'}` on a herd with no recent farrow
  yields no weaned premium.
- **Negative regression**: buy 8 breeding sows with the role, farrow, then process the litter:
  `sowHead` stays <= head and the premium is paid against the recorded litter.

## SW-09 (Low) - Swine manure handling wage is skipped entirely when cash is short

- **Where**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (Night swine block:
  `if (... tick.state.finance.cashCents >= handlingCents)` -> post labour/cash; no else).
- **Caller chain**: Night livestock tick. The check reads the pre-tick `tick.state` cash, not
  the running `ledger` cash.
- **Persisted before -> after**: cash 0: no ledger entry, no payable, no notice;
  `manureKg` unchanged. Cash 1,000 with 100 head: 100 c posted.
- **Ledger/NAV effect**: an obligation disappears instead of accruing; NAV is higher than a
  truthful payable would be by up to `handlingCents`.
- **Severity**: Low (small cents, but a fail-open obligation).
- **Proposed fix**: use the `payOrAccrue` pattern or the uncovered-obligation helper so the
  shortfall posts to `accounts_payable` with a notice; compare against ledger cash.
- **Positive regression**: cash 0, 100 swine: `accounts_payable` +100 and cash 0 after the Night;
  a notice names the handling charge.
- **Negative regression**: cash sufficient: exactly one labour/cash entry of 100 c per Night.

## SW-10 (Low) - `get_herd_status` reports `BUNK_CROWDED` when no bunk width is recorded, but the Night tick charges no bunk penalty

- **Where**: `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`
  (`assessBunkSpace(herd.speciesId, herd.head, herd.feedLot?.bunkCmPerHead ?? 0)`) vs
  `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (bunk block runs only when
  `feedLot?.bunkCmPerHead !== undefined`).
- **Caller chain**: `get_herd_status` read path vs Night tick.
- **Persisted before -> after**: no state change; the read says crowded with a 0.35 intake
  discount while the tick applies none.
- **Ledger/NAV effect**: none directly; the false alarm can mislead an agent into paying for
  unnecessary bunk work, or hide that no bunk constraint is actually modelled.
- **Severity**: Low (readout/settlement disagreement).
- **Proposed fix**: use one authority - either derive bunk adequacy from housing defaults in
  both places (`housingFacilityDefaults(kind).bunkCmPerHead`) or report `BUNK_UNRECORDED` in
  the status when the seam is absent, instead of `BUNK_CROWDED`.
- **Positive regression**: herd with no bunk record: status and Night agree (both use the housing
  default or both say unrecorded), and the intake discount is applied only if the status shows
  crowded.
- **Negative regression**: `bunkCmPerHead: 10` for swine: both status and Night apply the same
  intake discount.

## SW-11 (Low) - Shared-water disease contact is accepted but never supplied

- **Where**: `src/farmbench/engine/livestock-disease.ts#withinHerdContactFactor`
  (`sharedWater`), `#advanceHerdDisease` (forwards it);
  `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (does not pass it).
- **Caller chain**: Night livestock tick -> `advanceHerdDisease`.
- **Persisted before -> after**: no state change; contact factor is
  `(1 + density) * housing * 1` instead of `* 0.75` when `sharedWater === false`, or no uplift
  when shared water should raise it. As written, passing `sharedWater` never happens.
- **Ledger/NAV effect**: none directly; disease incidence is slightly different from the
  documented model.
- **Severity**: Low (the parameter is dead, not wrong).
- **Proposed fix**: pass `sharedWater` from persisted pen state (e.g. a shared trough or
  `waterQuality.troughSpaces > 0` with multiple herds) or delete the parameter and its docs.
- **Positive regression**: two herds sharing a trough: the tick passes `sharedWater` and
  `get_herd_status`/the notice stream exposes the contact factor used.
- **Negative regression**: a herd with its own waterer keeps the factor at 1.

## SW-12 (Medium) - Manure overflow and accumulation reach no field, water or neighbour

- **Where**: `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight`
  (overflow: one fine via `MANURE_STORAGE_KINDS[kind].overflowFineCents`, one
  `MANURE_OVERFLOW` notice, then `removeManureFromPool(stored, clampLossKg)` discards the excess);
  `src/farmbench/engine/livestock.ts#updateLivestock` (herd `manureKg` accrues with no clamp or
  pressure).
- **Caller chain**: Night livestock tick accrues -> finance Night `advanceManureStorageNight`
  (only when `extendedSystems.manureStorage` exists).
- **Persisted before -> after**: with a 1,000 kg lagoon and 100 swine (150 kg/day):
  `levelKg 1,000`, herd pool drops by the overflow, `marks` gains the facility, cash -18,000
  (lagoon fine) once; the excess mass is gone. Without a registered storage facility, the pool
  grows forever and nothing happens.
- **Ledger/NAV effect**: one fine and a mass disappearance; no nutrient credit, no water
  liability, no neighbour complaint, no NAV write-down of the lost mass.
- **Severity**: Medium (the N6 propagation chain is documented but only half-live).
- **Proposed fix**: route overflow through the existing waste/manure authorities: record a
  spill/runoff violation, apply field/water nutrient exposure or a liability, and a neighbour
  complaint (as `advanceDisposalCompounding` already does for dead stock); or publish
  `overflowPropagation: 'not_modeled'` and stop implying it. Bound the herd pool against
  registered capacity so accumulation has a state.
- **Positive regression**: storage at capacity, no spread for 7 days: the overflow posts a
  fine, a notice, a neighbour complaint and a bounded liability, and `get_manure_status` shows
  the debt; spreading clears the level and stops the charges.
- **Negative regression**: empty storage below freeboard: no fine, no complaint, mass conserved
  (`manure-invariants.ts#assertManureStorageMassConservation`).

## SW-13 (Low) - Housing/pen structural condition is inert

- **Where**: `src/farmbench/engine/housing.ts#HousingState` (`condition` 0..100, validated by
  `#validateHousingState`), no reader in capacity (`#checkHousingCapacity`), welfare
  (`livestock-welfare.ts#herdWelfare`) or a repair tool (`registry/housing.ts` exposes no repair
  action).
- **Caller chain**: `create_housing` writes condition; nothing consumes it.
- **Persisted before -> after**: condition 80 -> 0 changes no herd, capacity or welfare outcome.
- **Ledger/NAV effect**: none; a dilapidated pen has no consequence and no repair cost.
- **Severity**: Low (a validated but dead field; the water line is covered by `water_system`).
- **Proposed fix**: either read condition in capacity/welfare and add a priced repair action, or
  mark the field as descriptive in the schema and docs; for swine pen gates/structure there is
  currently no failure path to trace.
- **Positive regression**: set condition low -> capacity or welfare drops and `repair_housing`
  (new action) restores it for a posted cost.
- **Negative regression**: condition 100 -> unchanged capacity and no repair charge.

## SW-14 (Low) - `buy_livestock` reads `facilityId` that its advertised schema never exposes

- **Where**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`
  (`requestedFacilityId = stringArg(input,'facilityId')`) vs
  `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (`buy_livestock`
  `inputSchema` lists only species/head/housing/housingId/lactating/lactationDay/daysBred).
- **Caller chain**: `buy_livestock` -> handler facility binding (design capacity + MMP
  classification).
- **Persisted before -> after**: with `facilityId` the herd gains `facilityId` and the housing
  capacity check; without it, none. The provider schema cannot express the argument.
- **Ledger/NAV effect**: none directly; the facility binding changes MMP animal-unit capacity
  and the build cost decision.
- **Severity**: Low (undiscoverable seam).
- **Proposed fix**: add `facilityId` to the advertised schema and description (or remove the
  handler read).
- **Positive regression**: provider schema includes `facilityId`; passing a catalog swine
  facility binds the herd and `get_mmp_status` counts its AU.
- **Negative regression**: an unknown facility returns UNKNOWN_ID with no state change.

---

## Severity summary

| Id | Severity | One-line |
|---|---|---|
| SW-02 | Critical | Manual birth resets dam age and re-opens a nightly creep/cold-wet loss loop; assist mints 1 head |
| SW-01 | High | Creep loss sized by whole herd; welfare/tick disagree on unset warmth; no pre-farrow alert |
| SW-03 | Medium | Processed pork loses carried welfare at sale |
| SW-04 | Medium | Water `test` trusts caller values; `treat` is a paid no-op |
| SW-05 | Medium | `remove_manure` prices from caller `storageDays` |
| SW-06 | Medium | `cull_livestock` skips welfare/procedure pricing the other live outlet applies |
| SW-07 | Medium | `processor_delivery` accepts unweighed swine and leaks future slot capacity |
| SW-08 | Medium | Sow/nursery role has no caller; `sowHead` is write-only |
| SW-12 | Medium | Manure overflow reaches no field, water or neighbour |
| SW-09 | Low | Swine manure handling wage skipped when cash is short |
| SW-10 | Low | Bunk status false alarm vs Night |
| SW-11 | Low | `sharedWater` contact parameter is dead |
| SW-13 | Low | Housing condition is inert |
| SW-14 | Low | `facilityId` hidden from the buy schema |
