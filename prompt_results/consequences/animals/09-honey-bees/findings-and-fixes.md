# Findings and fixes - honey bees

Evidence classes: **source-verified** (read in current source/tests/catalog this session) and
**committed-artifact** (checked-in test/reference read, not re-executed). No runtime probe was
authorized, so no finding is runtime-probed.

Severity: Critical = run-ending or core consequence non-functional; High = major consequence
broken or money minted; Medium = material but bounded; Low = bookkeeping/cosmetic.

## Resolved since prior audit

- **BE-01 (prior: hive resale ignores buyer standing and honey withdrawal) - RESOLVED.**
  `src/farmbench/engine/bees.ts#sellHiveColony` now refuses an active
  `honeyWithdrawalUntilTick` (`HONEY_WITHDRAWAL_ACTIVE`, lines ~2163-2172) and prices buyer
  standing through `buyerStandingPriceMultiplier` with the persisted band allowed only to
  worsen the derived band (lines ~2181-2203). Covered by
  `tests/unit/engine/apiary-hive-sale.test.ts` (committed-artifact). The prior "no lien check"
  part is **not applicable**: `src/farmbench/engine/lender.ts#resolveCollateralValueCents`
  accepts only machines, structures and inventory lots, so apiary/hive assets are not
  pledgeable collateral.
- **BE-02 (prior: `disposeColony` recomputes cash though it posts no cash leg) - STILL OPEN**
  as BE-24 below. Current source still writes
  `finance: { ...state.finance, cashCents: accountBalanceCents(ledger, 'cash') }`.

## BE-11 (Critical) - `clean_storage` double-mitigates smoke taint and then writes `undefined` into canonical state

- **Where**: `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesCleanStorage`
  (subtracts `SMOKE_TAINT_MITIGATION_PCT` and sets `smokeTaintMitigationPct`, lines ~1501-1511);
  `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` (subtracts the
  mitigation again, lines ~90-93); `src/farmbench/engine/bees.ts#createApiarySystem`
  (returns `{ smokeTaintMitigationPct: undefined }` when the field is set, lines ~1537-1540);
  `src/farmbench/core/canonical.ts#encode` (throws on `undefined` object values, lines ~114-117
  and ~198-207); `src/farmbench/engine/facade.ts#stateHash` (calls `canonicalHash(state)`).
- **Caller chain**: `manage_bees action=clean_storage` -> `apiaryToolEntries` ->
  `manageBees` -> `manageBeesCleanStorage`; then `end_phase` -> `runTick` -> `apiary` slot ->
  `createApiarySystem` -> `settleApiaryWinterAndStorage`; then the runner commits the phase ->
  `snapshot` -> `stateHash` -> `canonicalHash` throws.
- **Persisted before/after**: before, `smokeTaintPct: 60`, no mitigation field. After the action,
  `smokeTaintPct: 35`, `smokeTaintMitigationPct: 25`. After the next tick, `smokeTaintPct: 10`
  and an own property `smokeTaintMitigationPct: undefined` on the apiary entry.
- **Ledger/NAV effect**: action posts `storage` debit / `cash` credit 1,200. The following
  commit fails; `classifyToolError` maps the `TypeError` to `HARNESS_ERROR` with
  `harness: true`, so the attempt is non-rankable. The NAV of the failed state is never scored.
- **Evidence class**: source-verified. The only covering test
  (`tests/unit/physiology-tails.test.ts`, "a smoke-taint mitigation lever lifts the state-derived
  grade") asserts the action's output and never ticks or hashes it (committed-artifact).
- **Fix**: make mitigation single-shot in one owner. In
  `settleApiaryWinterAndStorage`, do not subtract `smokeTaintMitigationPct` from
  `entry.smokeTaintPct` if the action already did; and remove the field without writing
  `undefined`, e.g. destructure it out of `entryWithoutLifecycle` and never spread it back
  (`const { smokeTaintMitigationPct: _mitigation, ...entryWithoutMitigation } = entry;`), or
  apply mitigation only in the tick and have the action stamp it without subtracting.
- **Positive regression**: state with `B-001` at `smokeTaintPct: 60`;
  `manage_bees {action:'clean_storage', colonyId:'B-001'}` returns OK; run one
  `createApiarySystem` tick; assert `smokeTaintPct === 35` (exactly one 25-point mitigation),
  `!Object.hasOwn(entry,'smokeTaintMitigationPct')`, and `stateHash(next)` returns a string.
- **Negative regression**: assert the ticked entry is not `smokeTaintPct: 10` (double
  mitigation) and that no apiary entry carries an own `smokeTaintMitigationPct: undefined`
  property after any tick; a canonical hash of both cases must not throw.

## BE-12 (High) - Engine-minted honey lots are untraceable, so every cash honey outlet refuses them

- **Where**: `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`
  mints the lot as `{ id, productId, quantity, unit, valueCents, grade, lotHoldUntilTick? }`
  (lines ~377-390) with no `origin`, `seedLotId`, `harvestReport` or `processedFromLotId`;
  `src/farmbench/engine/food-safety.ts#traceabilityComplete` requires one of those
  (lines ~432-455); `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  refuses `TRACEABILITY_INCOMPLETE` when `residueTestRequired(productId)` and any lot is
  untraceable (lines ~759-771). `honey_extracted` is in
  `food-safety.ts#RESIDUE_TESTED_PRODUCTS`.
- **Caller chain**: `manage_bees action=harvest` -> `harvestApiaryHoney` -> lot in
  `state.inventory`; `sell_product {product:'honey_extracted', qty}` -> `sellLivestockProduct`
  -> traceability refusal; direct market channels and the generic market product path both
  delegate to the same handler (`market-channels.ts` ~1021, `markets.ts` ~1077).
- **Persisted before/after**: before, no honey lot. After harvest, one `HNY-*` lot with no
  origin. No tool writes an origin onto it, so every retry is refused and the lot stays.
- **Ledger/NAV effect**: harvest posts `inventory` debit / `livestock_sales` credit for the lot
  value plus `labor` debit / `cash` credit; the lot remains an asset in NAV but can never be
  converted to cash. The later sale posting never happens.
- **Evidence class**: source-verified. Committed-artifact corroboration: every honey-sale test
  manually adds an origin before selling
  (`tests/unit/runner/apiary-tools.test.ts` ~52-59, `tests/unit/engine/apiary-hive-management.test.ts`
  `traceableHoneyLots`, ~62-78).
- **Fix**: stamp apiary lineage at mint in `harvestApiaryHoney`, e.g.
  `origin: { herdId: entry.colony.id, day, yearIndex }` or a dedicated apiary origin accepted by
  `traceabilityComplete`, and keep `chainAudit` as the apiary proof. Alternatively exempt honey
  from the generic traceability precheck because apiary lineage is checked separately by
  `apiarySaleBlocked`/`honeyTradeBlocked` - but that must be a documented outlet decision, not a
  silent weakening.
- **Positive regression**: establish `B-001`, seed `honeyKg: 1.5`, Evening, `manage_bees
  {action:'harvest'}` returns OK; `sell_product {product:'honey_extracted', qty:3}` returns OK
  without patching any lot.
- **Negative regression**: a harvested lot with a future `lotHoldUntilTick` still refuses with
  `RESIDUE_HOLD_ACTIVE` at every outlet, and a colony with `chemicalResidueViolation` still
  refuses with `HONEY_RESIDUE_VIOLATION`.

## BE-13 (High) - Requeen recovery cap is never cleared, giving a permanent free population floor

- **Where**: `registry-livestock-bees-actions.ts#manageBeesRequeue` sets
  `queenPopulationRecoveryCap: rules.starting_population` (line ~945);
  `src/farmbench/engine/bees.ts#createApiarySystem` applies recovery whenever
  `(queenStatus === 'queenright' || 'recovering') && cap !== undefined && population < cap`
  (lines ~1399-1413) and spreads the cap back unconditionally (lines ~1526-1528). No writer
  clears it.
- **Caller chain**: `manage_bees action=requeen` -> `manageBeesRequeue`; every later `apiary`
  tick.
- **Persisted before/after**: before, queenless colony with no cap. After requeen,
  `queenStatus:'recovering'`, `requeenUntilTick`, `queenPopulationRecoveryCap: 20000`. After the
  recovery window, `queenStatus:'queenright'` but the cap remains for the rest of the run.
- **Ledger/NAV effect**: free population regrowth raises `valueCents` and `effectiveHives`
  without feed, health or mitigation - an unpriced recovery that offsets starvation/winter
  losses and pollination decline.
- **Evidence class**: source-verified.
- **Fix**: clear `queenPopulationRecoveryCap` when `queenStatus` returns to `queenright` (and
  never apply it while queenright), or scope recovery strictly to
  `queenStatus === 'recovering'`.
- **Positive regression**: requeen a queenless `B-001`, advance past `requeenUntilTick` by one
  tick; assert `queenPopulationRecoveryCap === undefined` and that a later starvation drop is
  not spontaneously recovered.
- **Negative regression**: while `queenStatus === 'recovering'`, population below 20,000 does
  recover toward the cap at the published 2%/day rate.

## BE-14 (High) - Pollination offers and delivery credit ignore zoned stands

- **Where**: `src/farmbench/engine/bees.ts#createApiarySystem` builds `floweringFieldIds`
  from `field.cropStand` only (lines ~1095-1110) and checks delivery against
  `fieldById.get(seam.fieldId)?.cropStand` (lines ~1712-1736);
  `registry-apiary-contracts.ts#pollinationOffers` reads `field.cropStand` only
  (lines ~71-135). `ZoneState.cropStand` exists
  (`src/farmbench/engine/state/realism-contracts.ts#ZoneState`).
- **Caller chain**: zone planting (`plant_field zoneId/zones`) -> `crop-zones.ts#plantZone` ->
  zone stand; `manage_bees action=offers` / contract settlement reads only the field stand.
  Zoned harvest already prices pollination (`crop-zone-commit.ts#settleZonedHarvest` ->
  `harvestPollinationValueFactor`), so the crop gets hive benefit while the hive gets no
  contract credit.
- **Persisted before/after**: a field with flowering zone stands but no whole-field
  `cropStand` produces no offer, and `bloomOverlapDays` stays 0; at the contract end the
  contract settles `booking` with `fulfilledColonies: 0` and `settlementCents` = 25% of the
  fee, despite real bloom and delivered hives.
- **Ledger/NAV effect**: the farm receives only the deposit (already posted at acceptance);
  the remaining 75% fee is never paid. Crop yield still benefits from the hives.
- **Evidence class**: source-verified.
- **Fix**: add one shared helper (e.g. in `apiary-quality.ts` or `crop-zones.ts`) that returns
  the field's effective flowering crop from `field.cropStand` or any `field.zones[].cropStand`,
  and use it in offer generation, `floweringFieldIds` and `deliveredColonyIds`.
- **Positive regression**: plant a pumpkin stand only in `F-001` zones, accept the generated
  offer, advance to the end day at Night; assert `pollinationDelivered === true` and
  `settlementKind === 'delivery'`.
- **Negative regression**: a zoned stand that is `failed` or non-flowering still settles as
  `booking` with zero fulfilled colonies.

## BE-15 (High) - Rent-out pollination pays the farm for its own fields with no counterparty

- **Where**: `registry-apiary-contracts.ts#manageApiaryContracts` always writes
  `direction: 'rent-out'` (line ~491); `bees.ts#createApiarySystem` treats `rent-out` as income
  (`cash` debit / `custom_work` credit, lines ~1819-1824, ~1920-1947); the offer is generated
  from `state.fields` (the farm's own fields) and the colony seam is set to that same field.
  `POLLINATION_BOOKING_FEE_SHARE` is documented as the beekeeper's booking floor.
- **Caller chain**: `manage_bees action=offers` -> `accept_contract` -> deposit received;
  `apiary` Night tick -> settlement income.
- **Persisted before/after**: before, no contract. After acceptance, `apiaryContracts[]`
  accepted plus a cash increase (the deposit). After settlement, cash increases again by
  `settlement - deposit`. No other agent's account is debited.
- **Ledger/NAV effect**: `cash` is debited (increased) and `custom_work` credited (income)
  with no matching expense; the farm also receives pollination service on the same field.
  The 30-hive case yields ~232,500 cents/year plus crop benefit.
- **Evidence class**: source-verified. `tests/apiary-economics.test.ts` explicitly expects
  acceptance to raise cash (~233-235) and booking-only settlement to leave cash unchanged
  (~252-263) (committed-artifact), so this is an intended direction but an unmodelled payer.
- **Fix**: decide the counterparty. Either (a) generate offers against neighbour/coop fields
  and settle against that counterparty's standing, or (b) make own-field contracts
  `direction:'rent-in'` and debit the farm for the service (`contractor_expense`/cash), with
  the booking deposit paid rather than received.
- **Positive regression**: an own-field contract either debits cash at acceptance (rent-in) or
  names an external field/counterparty whose expense funds the farm's income.
- **Negative regression**: no posting may credit `custom_work` and `cash` from an offer whose
  field is owned by the same farm with no counterparty record.

## BE-16 (Medium) - Honey oversupply discount has no writer and carryover storage charges on every call

- **Where**: `src/farmbench/engine/specialty-contracts.ts#withHoneyOversupplyOnLot`
  (lines ~88-105) has no caller; `src/farmbench/engine/bees.ts#HONEY_OVERSUPPLY_DISCOUNT_SHARE`
  is read only by `#resolveHoneyOversupply` (lines ~498-545); the specialty sale reads
  `honeyOversupplyDiscountForSale` (`markets-specialty.ts` ~1383) which is always 0;
  `registry-livestock-bees-storage.ts#manageBeesStorage` charges `storageCostCents` on every
  call with no once key (lines ~55-91).
- **Caller chain**: `manage_bees action=storage` -> `honeyStorageEconomics` ->
  `resolveHoneyOversupply`; `sell_product`/specialty delivery -> discount reader.
- **Persisted before/after**: no lot ever carries `honeyOversupplyDiscountCents`,
  `honeyOversupplyDiscountedLb` or `honeyCarryoverCostCents`; the apiary entries only carry
  `storageDays`. Calling storage twice in one phase charges the same carryover cost twice.
- **Ledger/NAV effect**: repeated `storage` debit / `cash` credit postings for the same
  economic carryover; the bumper-flow discount never reduces a sale.
- **Evidence class**: source-verified.
- **Fix**: persist the oversupply outcome on the harvested lot (`withHoneyOversupplyOnLot`) at
  harvest, and key the storage charge once per apiary day (or per week of carried stock).
- **Positive regression**: harvest a lot above the channel cap; assert the lot carries the
  discount fields and the specialty sale posts `ipPayableCents` net of it; two `storage`
  calls in one day post one storage entry.
- **Negative regression**: a lot within the channel cap carries no discount and sells at the
  full quote; a second storage call on the next day posts once more.

## BE-17 (Medium) - Pesticide drift never taints honey or raises residue

- **Where**: `src/farmbench/engine/bees.ts#createApiarySystem` drift block (lines ~1212-1241)
  writes only a 5-point health loss, `lastDriftExposureOrdinal` and beekeeper standing;
  `chemicalResidueViolation` is written only by `manageBeesTreat` on a forced treatment with
  supers on (lines ~733-742); `apiary-quality.ts#honeyGrade` takes no drift input.
- **Caller chain**: active/complete-this-tick `spray_field` order -> apiary tick ->
  `beeDriftExposureFactor` -> health loss; harvest grade reads health/taint/residue only.
- **Persisted before/after**: before, clean colony. After a drift hit, `healthPct` -5 and
  `driftExposureFactor`/ordinal set; `smokeTaintPct` and `chemicalResidueViolation` unchanged.
- **Ledger/NAV effect**: only the health-scaled hive value and grade-via-health penalty;
  the honey is not condemned or downgraded for pesticide exposure.
- **Evidence class**: source-verified.
- **Fix**: on a drift hit at bloom (or on a contract field), accrue a bounded
  residue/taint share on the colony (or the next harvested lot) consumed by `honeyGrade`, and
  let `clear_honey_residue` be the lawful cure. Keep the pollinator-notice path exempt.
- **Positive regression**: complete an insecticide spray at flowering with adjacent hives and
  no notice; assert the next harvest grades down (or refuses) and a residue flag appears.
- **Negative regression**: with `manage_sprayer notify` active, the same pass adds no taint.

## BE-18 (Medium) - Queenless colonies count as full pollination and fulfil contracts

- **Where**: `src/farmbench/engine/bees.ts#effectiveHives` weights health and placement only
  (lines ~781-795); contract delivery accepts `population > 0 && healthPct > 0` without a
  queen check (lines ~1730-1735).
- **Caller chain**: queen-failure draw -> `queenStatus: 'queenless'`; agronomy/harvest
  pollination and contract settlement read `effectiveHives`/delivery.
- **Persisted before/after**: `queenStatus` and population persist; `effectiveHives` is
  unchanged by queen loss until health falls.
- **Ledger/NAV effect**: a queenless colony keeps earning full pollination credit and contract
  delivery, so N3's "weak pollination and contract loss" does not materialize.
- **Evidence class**: source-verified.
- **Fix**: fold queen status into the service weight (e.g. queenless at a documented fraction
  or zero) and require queenright for delivery credit.
- **Positive regression**: a queenless colony contributes less than the same colony queenright
  and is not counted as a delivered contract colony.
- **Negative regression**: a healthy queenright colony keeps full weight and delivery.

## BE-19 (Medium) - Split recovery gate is dead because `lastSplitTick` is never written

- **Where**: `src/farmbench/engine/apiary-gates.ts#splitGate` checks
  `entry.lastSplitTick > ticks` (line ~119) and publishes
  `#splitRecoveryUntilTick` (line ~132); no source writes `lastSplitTick` or calls
  `splitRecoveryUntilTick` (grep-verified), including
  `registry-livestock-bees-actions.ts#manageBeesSplit`.
- **Caller chain**: `manage_bees action=split` -> `manageBeesSplit` -> `splitGate`.
- **Persisted before/after**: after a split neither parent nor daughter records a recovery
  tick, so an immediate second split is allowed whenever the other gates pass (population
  halves, syrup halves).
- **Ledger/NAV effect**: repeated splits can farm daughter colonies and spread value without
  the documented recovery cost; the 6,000-cent split lot is consumed each time.
- **Evidence class**: source-verified.
- **Fix**: stamp `lastSplitTick` on parent (and optionally daughter) with
  `splitRecoveryUntilTick(ticks, rules.requeening_recovery_days)` in `manageBeesSplit`.
- **Positive regression**: split `B-001`; an immediate second split is refused with
  "colony is inside split recovery".
- **Negative regression**: after the recovery days and with all gates passing, a second split
  succeeds.

## BE-20 (Medium) - Hive sale bypasses the persisted honey residue violation

- **Where**: `src/farmbench/engine/bees.ts#sellHiveColony` (lines ~2140-2237) checks
  reservation, population, withdrawal, distress and buyer standing, but not
  `chemicalResidueViolation`; `disposeColony` likewise allows the colony to leave.
- **Caller chain**: `manage_bees action=sell_hive` -> `sellHiveColony`; honey sale for the same
  colony is blocked by `food-safety.ts#apiarySaleBlocked`.
- **Persisted before/after**: before, colony with `chemicalResidueViolation: true`; after sale,
  the colony is gone and `apiarySaleBlocked` no longer sees the flag.
- **Ledger/NAV effect**: `cash` debit / `apiary` credit at value x band multiplier; a
  condemned colony converts to cash.
- **Evidence class**: source-verified.
- **Fix**: refuse the sale (or price it as condemned) while `honeyResidueViolationActive` for
  that colony, with enabling `clear_honey_residue`.
- **Positive regression**: a clean colony sells once.
- **Negative regression**: a residue-flagged colony returns `HONEY_RESIDUE_VIOLATION` with
  enabling `clear_honey_residue` and posts no cash.

## BE-21 (Medium) - `sell_product` disappears when the last colony is lost, stranding honey lots

- **Where**: `src/farmbench/tools/registry.ts#LIVESTOCK_ONLY_TOOLS` includes `sell_product`
  (lines ~1041-1051) and admits it only via `hasDomain(state,'livestock')` or value-added
  inventory (lines ~1074-1077); `active-domains.ts#activeDomains` adds `livestock` only when
  `state.livestock.length > 0` (apiary adds `apiary`/`bees`, not `livestock`).
- **Caller chain**: winter loss or disposal removes the last colony; next phase
  `availableToolsForState` omits `sell_product`.
- **Persisted before/after**: honey lots remain in `state.inventory`; no livestock/apiary entry.
- **Ledger/NAV inventory effect**: the honey stays an asset at book value with no cash outlet
  until a colony or herd is re-created.
- **Evidence class**: source-verified.
- **Fix**: admit `sell_product` when a saleable livestock-product lot exists (e.g. honey),
  not only when a herd/apiary entity is live.
- **Positive regression**: with one honey lot and an empty apiary/livestock, `sell_product` is
  listed and sells it.
- **Negative regression**: with no livestock product, apiary, herd or processed inventory, it
  stays hidden.

## BE-22 (Medium) - Winter starvation stops after the grace window, and winter loss ignores the live reserve

- **Where**: `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`
  charges health/population only while `starvationTicks < starvationGraceTicks`
  (lines ~77-88); `src/farmbench/engine/bees.ts#createApiarySystem` snapshots
  `feedDeficitAtLoss` before the day-365 assessment clears the deficit (lines ~1477-1480,
  ~1584-1606); `calibrated-livestock.ts#winterLossFraction` takes only
  `feedDeficitKg`, not `syrupReserveKg`/`honeyKg`.
- **Caller chain**: apiary tick in winter -> starvation; day-365 night -> winter loss draw.
- **Persisted before/after**: `starvationTicks` caps at 28; deficit is cleared at assessment;
  a colony with zero reserve can still pass the loss draw at the base fraction.
- **Ledger/NAV effect**: under-priced winter mortality for starved colonies; fewer write-offs
  and more survivors than the calibrated 25-35% loss band implies for a bad keeper.
- **Evidence class**: source-verified.
- **Fix**: continue a bounded starvation debit while the reserve is empty (or until population
  zero), and include live reserve (`syrupReserveKg + honeyKg`) in the winter-loss fraction.
- **Positive regression**: a colony with an empty reserve through winter loses health every
  starvation tick and has a higher loss fraction than the same colony with a full ration.
- **Negative regression**: a fed colony records no starvation ticks and the base loss fraction.

## BE-23 (Low) - Drought dearth debits no health when no field seam exists

- **Where**: `src/farmbench/engine/bees.ts#createApiarySystem`: `bloomMultiplier` defaults to
  1 (line ~1247); dearth health is `FORAGE_DEARTH_HEALTH_PER_TICK * (1 - bloomMultiplier)`
  (lines ~1328-1338), so a drought-only dearth with no seam debits zero health while still
  applying population x 0.999.
- **Caller chain**: drought event/climate -> `droughtSeverity` -> `forageDearthTicks` after
  grace -> health debit.
- **Persisted before/after**: `forageDearthTicks` rises; health unchanged when no seam.
- **Ledger/NAV effect**: only the slow population decline.
- **Evidence class**: source-verified.
- **Fix**: use a bloom/death basis that is not 1 when no seam exists (e.g. the forage index),
  or debit a fixed documented amount for drought dearth.
- **Positive regression**: a drought dearth colony loses health after grace with no field seam.
- **Negative regression**: a non-dearth colony loses no health.

## BE-24 (Low, prior BE-02 still open) - `disposeColony` recomputes cash though it posts no cash leg

- **Where**: `src/farmbench/engine/bees.ts#disposeColony` (lines ~2114-2120).
- **Caller chain**: `manage_bees action=dispose_colony` -> `disposeColony`.
- **Persisted before/after**: colony removed; `losses` debit / `apiary` credit; `cashCents`
  rewritten to the ledger cash balance (unchanged in practice).
- **Ledger/NAV effect**: none numerically, but the write implies a cash movement that the
  posting does not contain.
- **Evidence class**: source-verified.
- **Fix**: drop the `finance.cashCents` rewrite (or only rewrite accounts actually posted).
- **Positive regression**: disposal reduces apiary book value by exactly `valueCents` once.
- **Negative regression**: assert no cash posting and `finance.cashCents` is untouched.

## BE-25 (Low) - Honey storage-day accumulation resets at the year boundary

- **Where**: `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage` sets
  `days = day === 1 ? 1 : min(365, storageDays + 1)` (line ~373).
- **Caller chain**: apiary Night tick -> `settleApiaryWinterAndStorage` -> `advanceHoneyStorage`.
- **Persisted before/after**: at day 365, `storageDays: 364`; at day 1 of the next year, `1`.
- **Ledger/NAV effect**: storage loss (`sqrt(days)`) restarts, so a long-held lot recovers grade
  at the year boundary even though taint and moisture persist.
- **Evidence class**: source-verified.
- **Fix**: carry `storageDays` across the year (cap 365) or document and surface the reset as a
  per-season climate restart in the readout.
- **Positive regression**: a lot at day 365 then day 1 keeps `storageDays + 1` (or a documented
  reset is published).
- **Negative regression**: no silent grade recovery from a boundary-only reset.

## BE-26 (Low) - Delivered contracts always report a settlement-risk mismatch

- **Where**: `src/farmbench/engine/bees.ts#createApiarySystem`: `riskMismatch` checks
  `!deliveryBasis.includes(contract.settlementRisk)` (lines ~1841-1843), but `deliveryBasis`
  for a delivery is built from colonies/forage/coordination/spray (lines ~1833-1840) and never
  contains the offered risk label; the mismatch note then fires even when the delivery matches.
- **Caller chain**: contract settlement -> `settlementNote` -> observation.
- **Persisted before/after**: every delivered contract with `settlementRisk` set gets
  "offered settlement risk ... differs from recorded delivery basis".
- **Ledger/NAV effect**: none; `settlementRiskFactor` is applied regardless.
- **Evidence class**: source-verified.
- **Fix**: compare against a structured delivery basis (e.g. whether the crop flowered in the
  window and the risk label's own band), not a substring of prose.
- **Positive regression**: a delivered contract whose basis matches the offered risk has no
  mismatch note.
- **Negative regression**: a genuinely mismatched basis still emits the note.

## BE-27 (Low) - No apiary fire, spill, structural or equipment-breakdown consequence exists

- **Where**: `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` has fire, flood,
  escape, spill and outage playbooks but no apiary target; `ApiaryState` has no structure or
  equipment condition; `manage_bees feed` moves inventory without a spill record.
- **Caller chain**: none - a fire or spill incident cannot reach colonies, honey lots or
  apiary workers.
- **Persisted before/after**: apiary state unchanged by any incident.
- **Ledger/NAV effect**: none.
- **Evidence class**: source-verified (recorded gap, per the audit prompt).
- **Fix**: either add an apiary incident seam (colonies, honey lots, worker injury, cleanup
  liability) or publish the omission as out of scope in the apiary docs.
- **Positive regression** (if implemented): an apiary fire incident removes/damages colonies and
  posts cleanup and liability once.
- **Negative regression**: a machinery fire never silently removes apiary colonies.

## Gate summary of findings

| Id | Severity | Short |
|---|---|---|
| BE-11 | Critical | `clean_storage` double mitigation and `undefined` canonical state |
| BE-12 | High | Honey lots untraceable, every cash outlet refuses |
| BE-13 | High | Requeen recovery cap never cleared |
| BE-14 | High | Zoned stands ignored by pollination offers/delivery |
| BE-15 | High | Rent-out pollination has no counterparty |
| BE-16 | Medium | Oversupply discount dead; storage charges per call |
| BE-17 | Medium | Pesticide drift never taints honey |
| BE-18 | Medium | Queenless colonies pollinate and fulfil contracts |
| BE-19 | Medium | Split recovery gate dead |
| BE-20 | Medium | Hive sale bypasses residue violation |
| BE-21 | Medium | `sell_product` hidden after colony loss |
| BE-22 | Medium | Starvation stops at grace; winter loss ignores reserve |
| BE-23 | Low | Drought dearth debits no health without seam |
| BE-24 | Low | `disposeColony` cash recompute (prior BE-02) |
| BE-25 | Low | Storage days reset at year boundary |
| BE-26 | Low | Settlement-risk mismatch note always fires |
| BE-27 | Low | No apiary fire/spill/structural/breakdown path |
