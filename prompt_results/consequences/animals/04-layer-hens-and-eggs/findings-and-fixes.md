# Findings and fixes - layer hens and eggs

Severity-ranked, source-first findings. Every finding is **source-verified** in the current
working tree; none is runtime-probed. Regression scenarios are exact specifications (public calls,
state assertions, ledger/NAV assertions) that were **not executed** - no runtime probe was
authorized.

## Resolved since prior audit

The prior reports in this folder are historical leads (dated 2026-12-16). Re-checked against
current source:

- **LY-01 "Warm-storage egg decay is unreachable" - STILL OPEN.** No egg-lot writer persists
  `holdingTempC` (grep: only `species-husbandry.ts` reads it; the writers are
  `performSpeciesChore`, `collectLivestock` and `automation-effects.ts`). Tracked here as
  FB-LY-01.
- **LY-02 "Manure handling wage is not posted for layer flocks" - STILL OPEN.**
  `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` still posts the per-head handling
  wage only under `herd.speciesId === 'swine'`. Tracked here as FB-LY-13.
- **LY-03 "Disposal compounding is one-shot per death movement" - RESOLVED.**
  `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` now derives
  night-scoped keys (`nightKeys = key@clockOrdinal`) and retains them in
  `extendedSystems.disposalCompoundedMovementIds`, so a Night re-run is idempotent while the
  next night compounds again as `daysLate` grows.
- **LY-04 "Pen-cleaning overdue is feedlot-only" - NOT REPRODUCIBLE / RESOLVED.**
  `src/farmbench/engine/care.ts#penCleaningDueDays` has no species guard (git blame dates this
  to 2026-11-30, before the prior audit), and `speciesChoreAlerts` applies it to every herd.
- **Prior "Floor eggs and contamination disposal: resolved" - PARTIALLY REOPENED.**
  `food-safety.ts#eggLotContaminationShare` and `#disposeContaminatedEggs` exist, but the
  manual collection paths never write the share they read. Tracked here as FB-LY-03.
- **Prior "Egg cold-chain storage decay: partially resolved" - STILL PARTIAL (FB-LY-01).**

## FB-LY-03 (High) - Manual egg collection quarantines a contaminated lot without the stamp the disposal cure requires

- **Where**: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (`collect_eggs`
  branch, egg-lot object around lines 421-449) and
  `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (egg lot around lines
  1985-2032). Contrast `src/farmbench/engine/automation-effects.ts` (automated collector), which
  writes `eggContaminationPct` and `storageQuality.eggContaminationPct` with the comment "a
  grade/quarantine label alone left the lot with no lawful cure".
- **Caller chain**: `perform_species_chore` / `manage_livestock action=collect` -> lot in
  `state.inventory` -> `sell_product` -> `sellLivestockProduct` -> `lotFoodSafetyBlock` ->
  `isLotQuarantined` -> `LOT_QUARANTINED`; `dispose_contaminated_eggs` ->
  `disposeContaminatedEggs` -> `eggLotContaminationShare(lot) <= 0` -> `LOT_NOT_CONTAMINATED`.
- **Persisted before/after**: `H-001.floorEggContaminationPct > 0`; after collection the lot is
  `{ grade: 'contaminated', quarantined: true, hazardAssay: 'contaminated' }` but has no
  `eggContaminationPct` (neither top-level nor in `storageQuality`). `sample_lot` persists
  identity evidence only and never clears `quarantined`.
- **Ledger/NAV effect**: the lot's book value is frozen in inventory; the documented 2,500c
  disposal cannot post. The forced-sale outlet can still remove it through
  `disposeRefusedLot` at a quantity-scaled cost (floor 2,500c, cap 50,000c) - up to 20x the
  documented cure - and donation cannot.
- **Evidence**: source-verified.
- **Fix**: in both manual collection branches, when `floorContaminationPct > 0`, write
  `eggContaminationPct: floorContaminationPct / 100` on the lot and the same value into
  `storageQuality` (the automation writer is the reference), keeping `grade`/`quarantined`.
- **Positive regression**: register species detail on `H-001`, force `floorEggContaminationPct`
  (e.g. via a Night with wet litter and uncollected eggs), `perform_species_chore
  { herdId: 'H-001', choreId: 'collect_eggs' }`; assert the new lot satisfies
  `eggLotContaminationShare(lot) > 0`, `sell_product { product: 'eggs' }` returns
  `LOT_QUARANTINED`, then `dispose_contaminated_eggs { lotId }` returns OK, removes the lot and
  posts exactly 2,500c losses/cash.
- **Negative regression**: a clean collection (`floorEggContaminationPct = 0`) must leave
  `eggContaminationPct` absent, sell normally, and `dispose_contaminated_eggs` must return
  `LOT_NOT_CONTAMINATED` without a posting.

## FB-LY-02 (Medium) - `check_brooder` on any flock older than 9 days records an out-of-band temperature and causes seven Nights of health loss

- **Where**: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`
  (`check_brooder`: `brooderTempC = max(20, 33 - min(10, daysSinceBirth))`) and
  `#advanceSpeciesChoresNight` (`BROODER_TEMP_MIN_C` 24, `BROODER_TEMP_MAX_C` 35,
  `BROODER_HEALTH_PENALTY` 1).
- **Caller chain**: `perform_species_chore choreId=check_brooder` -> `speciesDetail.brooderTempC`
  -> Night pass -> health debit while the stamp is fresh (< 7 days).
- **Persisted before/after**: at `H-001` (126 days) the chore writes `brooderTempC: 23` and
  `healthPct +1` (cap 100); each of the next Nights subtracts 1 health until the 7-day expiry
  removes the stamp, i.e. net -6 health for a 900c chore advertised as `+1`.
- **Ledger/NAV effect**: labor debit / cash credit 900c, plus the welfare/condition and
  mortality exposure of 6 lost health points.
- **Evidence**: source-verified.
- **Fix**: compare the recorded temperature against the age-aware band already
  published by `assessBrooder` (or clamp the recorded value into 24..35), e.g.
  `Math.min(BROODER_TEMP_MAX_C, Math.max(BROODER_TEMP_MIN_C, 33 - Math.min(10, herd.daysSinceBirth ?? 0)))`,
  or record no `brooderTempC` for flocks past the brooding age while still stamping the check.
- **Positive regression**: `perform_species_chore { herdId: 'H-001', choreId: 'check_brooder' }`
  returns OK; assert `speciesDetail.brooderTempC` is within the age-appropriate band, `healthPct`
  is +1, cash is -900c; advance one Night and assert the brooder leg changes no health.
- **Negative regression**: a state fixture with `speciesDetail.brooderTempC = 40` still loses 1
  health per Night (the band penalty stays live for a genuinely hot setting). Separately,
  `manage_livestock { action: 'microclimate', herdId: 'H-001', brooderTempC: 40 }` writes the
  top-level `herd.brooderTempC`, which is priced by `herdDiscipline`/`assessBrooder` (not by the
  Night 24-35 band) and must still carry its documented gain/yield penalty.

## FB-LY-01 (Medium) - Warm-storage egg cold-chain decay is unreachable

- **Where**: `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` (cold-chain
  block: `warm = (stored.holdingTempC ?? EGG_SAFE_STORAGE_TEMP_C) > EGG_SAFE_STORAGE_TEMP_C`).
  No egg-lot writer sets `holdingTempC` (`performSpeciesChore`, `collectLivestock`,
  `automation-effects.ts`); the field is written only by crop/produce quality paths and the
  flower cooler.
- **Caller chain**: egg lot creation -> Night cold-chain block -> `EGG_COLD_CHAIN`/`EGG_STALE`.
- **Persisted before/after**: `storageQuality { storedYearIndex, storedDay }` only; `holdingTempC`
  absent, so the lot is always treated as 7C and only the 21-day stale step can fire.
- **Ledger/NAV effect**: warm-stored eggs keep grade A/B instead of stepping to C; the documented
  cold-chain refusal is not realized.
- **Evidence**: source-verified.
- **Fix**: stamp `holdingTempC` at every egg-lot writer from the actual holding environment
  (bound cooler, cold storage, or the published coop temperature), and default an unknown
  environment to the coop temperature rather than the safe threshold; read it in the Night block.
- **Positive regression**: create a lot with `holdingTempC: 15`, advance 7 Nights -> grade B and
  `EGG_COLD_CHAIN`; at 14 Nights -> grade C. **Negative regression**: `holdingTempC: 3`, advance
  21 Nights -> grade B once (`EGG_STALE`), never C before 14 warm days.

## FB-LY-04 (Medium) - Shell quality never decays with flock age or feed/water neglect

- **Where**: `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` and
  `#layerAgeFactor`; the only `shellQualityPct` writers are `startForcedMolt` (-6, floor 60),
  molt recovery (+4, cap 100) and `compactPoultryBatches` (minimum). Feed/water shortfall lowers
  lay (`productionSufficiency`) but not shell.
- **Caller chain**: Night program pass -> batch shell -> `layerLayMultiplier` shellFactor ->
  `eggChoreGrade`/`eggLotGrade` (< 80 -> B) -> sale multiplier.
- **Persisted before/after**: shell stays 100 for the life of the flock regardless of starvation
  or age; the "~18 mo lay" cycle never grades the eggs down.
- **Ledger/NAV effect**: no shell-driven discount ever applies to live-flock eggs.
- **Evidence**: source-verified.
- **Fix**: in `advanceLayerProgramNight`, decay `shellQualityPct` by age (e.g. -1 per 30 mature
  days after day 150, floor 60) and by persisted feed/water shortfall (e.g. -0.5 per Night at
  zero sufficiency), keeping molt recovery as the only raise.
- **Positive regression**: a flock starved for 10 Nights has `shellQualityPct < 100`, and its
  next collected lot grades B (`eggLotGrade` shell < 80) and prices below an A lot.
  **Negative regression**: a fully fed flock at 200 days keeps shell at 100 (no decay before the
  published threshold).

## FB-LY-05 (Medium) - Range-housing egg premium is attributed from one arbitrary lot

- **Where**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  (`eggSourceHerd` = first lot origin or `welfareHerds[0]`) and
  `#eggHousingPremiumMultiplier` used in `settlementStageMultiplier`.
- **Caller chain**: `sell_product { product: 'eggs' }` -> all egg-unit lots pooled -> one housing
  premium for the whole quantity.
- **Persisted before/after**: mixed-origin inventory (a free-range lot first, confinement lots
  after) earns 1.12 on every sold dozen; the settlement derives one housing basis from the first
  resolvable lot instead of allocating it across lots.
- **Ledger/NAV effect**: up to +12% revenue on eggs that did not earn the range premium.
- **Evidence**: source-verified.
- **Fix**: price per sold lot by its own `origin.herdId` housing (allocate quantity across lots
  and weight the multipliers), or restrict one sale to lots of a single housing class.
- **Positive regression**: two flocks, one free-range and one confinement, each with a lot;
  `sell_product { product: 'eggs', qty: <all> }` must return a revenue equal to the sum of each
  lot's own base x premium, not `1.12 x` the whole. **Negative regression**: a single
  confinement lot never earns 1.12 even when a free-range egg lot exists in inventory.

## FB-LY-06 (Medium) - Broodiness laying debit is dead state

- **Where**: `src/farmbench/engine/species-husbandry.ts#floorEggNightPatch` writes `broodyHead`
  from `poultry.ts#broodinessSuppressionFor`; no source file reads `broodyHead` (grep across
  `src/farmbench` returns only the writer, the seam declaration, the cleared-state constant and
  the automation writer).
- **Caller chain**: uncollected eggs -> `broodinessSuppressionFor` -> `broodyHead` -> nothing.
- **Persisted before/after**: `broodyHead` rises to a bounded value, then is cleared on collection;
  lay is unchanged by it.
- **Ledger/NAV effect**: the documented "bounded broodiness laying debit" never reaches revenue.
- **Evidence**: source-verified.
- **Fix**: multiply `layerProductionFactor`'s multiplier by
  `broodinessSuppressionFor(herd.productUnits, herd.head)` (or delete the seam and the lat.md
  claim).
- **Positive regression**: a flock with many uncollected eggs has a lower `layMultiplier` than a
  flock with none at equal light/shell/age. **Negative regression**: with zero uncollected eggs
  the multiplier is identical to today's value (1.0 suppression).

## FB-LY-10 (Medium) - Clinical-sick latch is not cleared by natural recovery or a vet call

- **Where**: `src/farmbench/engine/livestock-health.ts#deriveClinicalSick` +
  `#clinicalRecoveryComplete`; `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock`
  clears disease only; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` writes the
  flag only when it changes.
- **Caller chain**: HPAI/severity >= 0.5 sets `clinicalSick`; disease clears after 14 Nights;
  `deriveClinicalSick` still returns true because the input `clinicalSick === true` and
  `recoveryComplete` is false with no treatment.
- **Persisted before/after**: `clinicalSick: true` persists after `disease` is gone; every
  livestock-product/live sale refuses `CLINICAL_SICK` until a treatment course completes.
- **Ledger/NAV effect**: herd is unsellable; value frozen.
- **Evidence**: source-verified.
- **Fix**: treat recovery as complete when no disease is present and no outstanding treatment
  remains (or clear `clinicalSick` in `callVetLivestock` after the vet script).
- **Positive regression**: infect `H-001`, let 14 Nights clear the disease, `call_vet` (with a
  vet script) -> `herd.clinicalSick === false` and `sell_product` no longer returns
  `CLINICAL_SICK`. **Negative regression**: while a treatment withdrawal is still active,
  `clinicalSick` stays true and the sale stays refused.

## FB-LY-11 (Medium) - Donation outlet skips the herd withdrawal clock

- **Where**: `src/farmbench/engine/community.ts#donationOutletDecision` calls
  `sharedOutletLotBlock(lot, clock, 'donation')` without `withdrawalActive`; compare
  `sellLivestockProduct` which forwards the herd withdrawal probe.
- **Caller chain**: donate egg lot -> lot-level gate only -> lot leaves inventory.
- **Persisted before/after**: eggs collected during an active treatment withdrawal can be
  donated; the lot's herd is never consulted.
- **Ledger/NAV effect**: no cash to the farmer; the lot is removed without the sale refusal that
  applies everywhere else. Food-safety exposure to the recipient.
- **Evidence**: source-verified.
- **Fix**: pass `withdrawalActive: lotWithdrawalProbe(state.livestock, lot, clock.ticks,
  state.inventory).withdrawalActive` from the donation tool (and the insurance/collateral
  outlets for animal products).
- **Positive regression**: a withdrawal-active layer with a collected egg lot: donation returns
  `LOT_REFUSED`/`WITHDRAWAL_ACTIVE` and inventory is unchanged. **Negative regression**: after
  the withdrawal elapses, the same donation succeeds and removes exactly that lot.

## FB-LY-13 (Medium) - Layer manure accrues with no nightly handling wage

- **Where**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (the
  `MANURE_HANDLING_CENTS_PER_HEAD_DAY` block is `herd.speciesId === 'swine'` only); manure
  accrual is in `updateLivestock` (`manureKgPerHead: daily_manure_kg_per_head / 4`).
- **Caller chain**: Night tick -> manureKg accrual -> optional `remove_manure` tool charges at
  removal.
- **Persisted before/after**: `H-001.manureKg` grows by 0.025 kg/head/day (1.5 kg/day at 60 head)
  with no posted handling cost; a layer farmer pays only when manually removing.
- **Ledger/NAV effect**: labor expense understated versus the published per-head handling wage.
- **Evidence**: source-verified (prior LY-02 still open).
- **Fix**: generalize the Night handling block to every species with a published
  `MANURE_HANDLING_CENTS_PER_HEAD_DAY`, keeping the cash-clamp behavior.
- **Positive regression**: one Night with `H-001` head 60 posts exactly
  `60 * MANURE_HANDLING_CENTS_PER_HEAD_DAY` to labor/cash (when cash covers it). **Negative
  regression**: a zero-head herd posts nothing; a cash-short herd accrues no negative cash.

## FB-LY-07 (Low) - Chore alert `enablingTool` does not resolve to a registered tool

- **Where**: `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` emits
  `perform_species_chore choreId=<chore>`; `src/farmbench/engine/enabling-tool-integrity.ts#parseToolReference`
  splits only `\s+action[:=]\s*`, so the whole string is the tool name and
  `validateRegisteredToolReference` returns `UNKNOWN_TOOL`; the `observe-views.ts` fan-in does not
  validate or drop it.
- **Caller chain**: `speciesChoreAlerts` -> `alertFanIn` -> `buildObservation`.
- **Persisted before/after**: read-only.
- **Ledger/NAV effect**: none.
- **Evidence**: source-verified.
- **Fix**: emit `perform_species_chore action=<choreId>` (the resolved form used by the
  `eggLay` view), or extend `EMBEDDED_ACTION` to also split `choreId=`.
- **Positive regression**: `get_observation` chore alert `enablingTool` passes
  `isRegisteredToolReference`. **Negative regression**: an invented tool name is still dropped
  or flagged.

## FB-LY-08 (Low) - `sharedWater` contact modifier has no live caller

- **Where**: `src/farmbench/engine/livestock-disease.ts#withinHerdContactFactor` accepts
  `sharedWater`, but `advanceHerdDisease` never forwards one and no caller passes it.
- **Caller chain**: none.
- **Persisted before/after**: contact factor always uses the default (water = 1).
- **Ledger/NAV effect**: none directly; documented spread reduction from unshared water is absent.
- **Evidence**: source-verified.
- **Fix**: pass `sharedWater` from persisted trough/system state in `advanceHerdForTick`, or
  remove the option from the helper.
- **Positive regression**: two herds, one with a shared trough: the shared herd's contact factor
  is higher. **Negative regression**: without the seam the factor is exactly today's value.

## FB-LY-09 (Low) - Full depopulation erases herd history

- **Where**: `src/farmbench/tools/livestock/registry-livestock-followups.ts#depopulateFollowup`
  (`livestock.splice(index, 1)` when remaining head <= 0).
- **Caller chain**: `manage_livestock action=depopulate` -> herd removed -> only a bounded
  `DEPOPULATION_ORDER` notice remains.
- **Persisted before/after**: the herd's movements, value and disease history disappear with the
  row; NAV cannot double count, but the disposition history is not inspectable.
- **Ledger/NAV effect**: indemnity + write-off posted once; no residual herd value.
- **Evidence**: source-verified.
- **Fix**: append a `depopulation` movement and retain a zero-head archival record (or a
  processed lot with provenance) before removing the live herd.
- **Positive regression**: after full depopulation, `get_livestock_movements` still reports the depopulation row. **Negative regression**: the herd is not counted in NAV or in a second sale.

## FB-LY-12 (Low) - Opening flock advertises `coop + range` but is seeded with no housing

- **Where**: `src/farmbench/catalog/data/animals/animals.json` (`layer.housing = "coop + range"`)
  vs `src/farmbench/engine/scenario.ts#LIVESTOCK` (no `housing`, no `housingId`) and
  `#STRUCTURES` (no housing/coop entry).
- **Caller chain**: `eggHousingPremiumMultiplier` / `eggChoreGrade` default to confinement when
  no facility exists.
- **Persisted before/after**: opening `H-001` prices as confinement (1.0) and grades `A`, not
  `free-range A`.
- **Ledger/NAV effect**: the advertised range premium is not available until the agent builds
  and moves into housing.
- **Evidence**: source-verified (catalog and scenario).
- **Fix**: seed a free-range/coop housing entry for `H-001` (and assign `housingId`), or correct
  the catalog descriptor to confinement.
- **Positive regression**: a fresh run's `H-001` shows a housing row of kind `freerange` and
  `eggHousingPremiumMultiplier` returns 1.12. **Negative regression**: a confinement-assigned
  flock still returns 1.0.

## FB-LY-14 (Low) - `perform_species_chore` description contradicts the egg-lot behavior

- **Where**: `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`
  (description: `collect_eggs (counting only, no saleable lot)`) vs
  `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (appends a graded,
  origin-stamped `EGG-CHORE-...` lot and posts inventory/livestock_sales).
- **Caller chain**: provider reads the description -> calls the chore -> receives `eggLotId`.
- **Persisted before/after**: a saleable lot exists after `collect_eggs`.
- **Ledger/NAV effect**: inventory + `dozens * EGG_CENTS_PER_DOZEN`, `livestock_sales` credit.
- **Evidence**: source-verified.
- **Fix**: correct the description to "books the nightly accrual into a graded, origin-stamped
  lot; never mints units".
- **Positive regression**: `collect_eggs` on a flock with >= 12 units returns `eggLotId` and the
  lot is sellable. **Negative regression**: with zero accrued units it returns
  `INSUFFICIENT_PRODUCTION` and creates no lot.

## Severity summary

| Severity | Findings |
|---|---|
| Critical | none |
| High | FB-LY-03 |
| Medium | FB-LY-01, FB-LY-02, FB-LY-04, FB-LY-05, FB-LY-06, FB-LY-10, FB-LY-11, FB-LY-13 |
| Low | FB-LY-07, FB-LY-08, FB-LY-09, FB-LY-12, FB-LY-14 |

Overall the layer/egg consequence chain is **partially functional**: the core loop (reserve ->
lay -> collection -> grade -> sale gate -> ledger/NAV) is implemented and state-derived, while
shell-quality progression, warm cold-chain, the manual contamination stamp, range-premium
attribution and the clinical-sick latch remain open seams.
