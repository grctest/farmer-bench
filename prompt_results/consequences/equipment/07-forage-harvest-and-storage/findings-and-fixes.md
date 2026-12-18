# Findings and fixes - forage harvest and storage

Run identity: seed 1, ruleset `realism_v1`, standard opening, observability full, perturbation baseline, difficulty standard, stance pragmatist, 365-day horizon (730 for multi-season). Runtime not re-probed.

## Resolved since prior audit

Prior reports in this folder are historical. Each prior finding is reconciled against current source:

- **Prior F-07-01 (High, unsafe forage blocked for sale but still feedable)** - **still open** as this report's F-07-01. Current evidence: `src/farmbench/engine/waste-system.ts#unsafeForageConsumptionBlock` still has no caller outside the waste Night loop, and `src/farmbench/engine/livestock-nutrition.ts#consumeStoredForage` still has no safety gate.
- **Prior F-07-02 (Medium, wet-bale combustion settles in one night)** - **resolved**. `src/farmbench/engine/forage.ts#baleForage` stamps a persisted `combustionRiskPct`, and `src/farmbench/engine/forage.ts#advanceForageNight` re-derives heating from the persisted `moisturePct` and re-rolls combustion on the isolated `forage.combustion` stream every Night while the lot survives; `FORAGE_COMBUSTION_MAX_LOSS_SHARE` (0.2) is a per-Night bound, not a lifetime one. Implementing symbols: `forage.ts#baleForage`, `#advanceForageNight`, `#FORAGE_COMBUSTION_MAX_LOSS_SHARE`.
- **Prior F-07-03 (Low, every forage implement is non-opening)** - **still open / by design**. `equipment.json#starting_fleet` still has no forage implement; disclosed in this report's README.
- The prior README's claim that combustion *spread* was technically supported is **superseded** by this report's F-07-02: the structure/worker/liability spread branch cannot see forage bales in current source. That prior claim was historical, not a numbered finding.

The F-07-xx ids below are re-issued against current source and do not correspond to the prior report's numbering; the reconciliation above is authoritative.

## Open findings

### F-07-01 - High - Unsafe forage is refused for sale but still eaten by the herd

- File/symbol: `src/farmbench/engine/waste-system.ts#isUnsafeForageLot`, `#unsafeForageConsumptionBlock` (only caller: the waste Night loop at `waste-system.ts` lines 770-796) versus `src/farmbench/engine/livestock-nutrition.ts#consumeStoredForage` (caller `#topUpWinterReserve` at `livestock-nutrition.ts:1065-1066`, called from `src/farmbench/engine/livestock-tick.ts:1374`).
- Caller chain: Night herd tick -> winter switchover -> `topUpWinterReserve(inventory, shortfallKg, ...)` -> `consumeStoredForage(inventory,'hay',kg)` consumes any hay kg lot FIFO. The unsafe-forage gate runs in a different Night pass and only charges a disposal duty plus a notice; it removes nothing and quarantines nothing.
- Persisted before/after: before, inventory carries a wet/heated hay lot (`storageQuality.moisturePct >= 22` or high `combustionRiskPct`) with positive quantity and a hungry ruminant herd. After, the lot's kg and book value are drawn into the herd reserve (`feedReserveKg`, `feedReserveValueCents`) and the herd is fed; the lot is not refused, quarantined or removed.
- Ledger/NAV effect: stored-feed book value moves to feed expense at consumption; NAV falls with the inventory but the herd gains ration value. The waste disposal duty may still post cash for a lot that no longer exists.
- Evidence class: source-verified.
- Severity: High.
- Exact fix: gate the ration draw on the same authority, e.g. in `consumeStoredForage` skip any lot where `unsafeForageConsumptionBlock(lot, clock) !== null` (or pass a `blocked` predicate from `topUpWinterReserve`), emit one notice naming `manage_forage`/`sample_lot`, and make the waste pass skip lots already consumed.
- Regressions:
  - Positive: a sound hay lot of the same product is consumed normally and the herd ration completes.
  - Negative: a 22% moisture hay lot with a hungry herd stays unconsumed, the herd reports a shortfall, and the disposal/refusal notice names the enabling tool.

### F-07-02 - High - Bale combustion spread and co-storage contagion cannot see forage bales

- File/symbol: `src/farmbench/engine/infrastructure-assets.ts#applyStorageCombustionNight` (Night caller `advanceInfrastructureNightTick` at line 3383), `#lotsInStructure` (filters `lot.storageStructureId`), the wet-bale branch at lines 2915-2934; `src/farmbench/engine/drying.ts#applyCoStoredRiskIndexesNight` (caller `src/farmbench/engine/market-system.ts:755`), `#ownMycotoxinRiskIndexForCoStorage` (returns null without top-level `lot.moisturePct`).
- Caller chain: infrastructure Night tick -> `applyStorageCombustionNight` -> `lotsInStructure(structure.id)` -> wet-bale warning and bale-fire roll. Forage bale mint at `src/farmbench/engine/forage.ts#baleForage` (lines 1208-1238) writes moisture only into `storageQuality.moisturePct` and writes no `storageStructureId`.
- Persisted before/after: before, a 21% bale (combustion risk up to ~75%) sits in the barn. After, no `BALE_COMBUSTION_WARNING`, no structure condition loss, no 10,000c liability, no safety incident, and co-stored grain never inherits the bale's risk. `advanceForageNight` may still burn up to 20% of the bale itself.
- Ledger/NAV effect: the structure damage/liability postings never happen; NAV keeps the full structure and no payable.
- Evidence class: source-verified.
- Severity: High.
- Exact fix: either stamp top-level `moisturePct` and the real storage structure on the bale inventory row in `baleForage`, or resolve the forage seam (`storageId`, `moisturePct`, `combustionRiskPct`) inside `applyStorageCombustionNight`/`ownMycotoxinRiskIndexForCoStorage`; keep the existing once-keyed notices and `BALE_FIRE_*` constants.
- Regressions:
  - Positive: a 21% bale held in the barn produces the warning and, on a seeded hit, exactly one structure condition loss, one liability posting and one safety incident.
  - Negative: a 16% bale produces nothing, and a second Night does not double-post the same fire.

### F-07-03 - High - The wet-bale sale gate is vacuous and combustion risk is never refused

- File/symbol: `src/farmbench/engine/forage.ts#baleForage` (refuses `moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT`, lines 1015-1017), `#forageLotSaleBlockReason` (lines 319-342), `#haySiloHeatingRisk` (lines 303-317), `#advanceForageNight` heating/unsaleable (lines 891-905).
- Caller chain: `sell_forage` (`src/farmbench/tools/registry/markets.ts:788`) -> `forageLotSaleBlockReason`. Because baling refuses 22%+, every minted lot is <=21%; therefore `lot.moisturePct >= 22`, `haySiloHeatingRisk` (>22 and warm holding) and `heatingRisk`/`unsaleable` can never become true. A 21% bale carrying a high `combustionRiskPct` sells without refusal.
- Persisted before/after: before, lot moisture 21, quality, `combustionRiskPct` ~75. After a sale, the lot is gone and cash is received with no drying, testing or refusal; a feed draw is likewise unaffected.
- Ledger/NAV effect: cash is credited at the normal forage quote; no drying cost or refusal is posted.
- Evidence class: source-verified.
- Severity: High.
- Exact fix: derive the sale/feed refusal from the same persisted risk the Night roll uses (`combustionRiskPct` above a published threshold, and/or `storageQuality.moisturePct` above the safe band), not only from a >22% moisture that the bale path cannot produce; keep caller moisture/grade arguments ignored.
- Regressions:
  - Positive: a 16% bale sells at the normal quote.
  - Negative: a 21% bale with high combustion risk is refused until dried or moved, and a caller `moisturePct`/`grade` cannot clear it.

### F-07-04 - Medium - Baler calibration prices against the tractor, and its lot mutation is dead

- File/symbol: `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` lines 1356-1368 (`machines.find(m => m.machineId === order.machineId)`); `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` lines 1406-1449 (lot lookup `candidate.inventoryLotId === \`L-${order.id}\``).
- Caller chain: scheduler completion -> `applyFieldOperationCompletion` -> `applyForageWorkOrderCompletion`. `order.machineId` is the power unit; the baler is `order.configuredAttachmentId`. A tractor with no `baler` stamp makes `calibrationOverdue('baler', undefined, now)` return true, so the 6% bale haircut applies even to a calibrated baler. The later machinery branch searches `L-<orderId>`, but canonical forage inventory ids are `L-FORAGE-<year>-<day>-<sequence>` (`src/farmbench/core/ids.ts#canonicalForageInventoryLotId`), and straw is `L-<orderId>-STRAW`, so its lot-quality mutation never lands (notice only).
- Persisted before/after: before, baler calibration is current. After baling, the lot is still charged 6% because the tractor was read; the BALER_UNCALIBRATED notice may also fire from the machinery pass while the lot mutation there is a no-op.
- Ledger/NAV effect: lot value/qty is understated by 6% at every bale; no cash posting.
- Evidence class: source-verified.
- Severity: Medium.
- Exact fix: resolve the working implement (`workingMachineId(state, order, order.machineId)` or `configuredAttachmentId`) before reading `calibrationDays.baler`; delete the dead machinery-system lot branch or key it by the canonical forage id (and `-STRAW`) behind a once key.
- Regressions:
  - Positive: a calibrated baler yields the full bale quality factor.
  - Negative: an overdue baler loses exactly 6% once, with no second charge from the machinery hook.

### F-07-05 - Medium - Forage storage kind is immutable after baling; no move-to-better-storage recovery

- File/symbol: `src/farmbench/engine/forage.ts#baleForage` persists `storageId` on the lot (line 1174); `manage_forage` only exposes schedule/test/budget/status (`src/farmbench/tools/registry-work-order-forage.ts:52-365`); `src/farmbench/tools/registry/storage.ts#moveStorageLot` only rewrites the inventory `storageStructureId` and never the forage seam or `storageQuality.storageId` read by `advanceForageNight` and `src/farmbench/engine/crop-quality.ts:1377-1381`.
- Persisted before/after: a field-stack lot (4%/month) or bag lot stays on that spoilage band for its whole life; moving the inventory row to the barn changes nothing about rot, and `FORAGE_STORAGE` costs are charged only at bale time.
- Ledger/NAV effect: no handling cost is charged for a move that cannot happen; the higher monthly loss keeps draining NAV.
- Evidence class: source-verified.
- Severity: Medium.
- Exact fix: add a paid `manage_forage action=move` that rewrites `lot.storageId` and `storageQuality.storageId` after a capacity check, or make `manage_storage move` update the forage seam for hay lots.
- Regressions:
  - Positive: a field-stack lot moved to the barn drops from 4% to 0.5% monthly loss with the handling fee posted once.
  - Negative: a move into a full barn is refused with no state change.

### F-07-06 - Medium - Forage spoilage shrink is not posted to the ledger

- File/symbol: `src/farmbench/engine/forage.ts#advanceForageNight` lines 795-906 consume `lossKg` through `consumeInventoryQuantity` but post a ledger entry only for combustion (lines 856-874); `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` lines 1376-1408 updates `storageLossPct` for `nightlySpoilageOwned` lots and posts nothing.
- Persisted before/after: inventory quantity and value fall each Night while the `inventory` ledger account keeps its prior balance; no `losses`/`inventory` entry records the rot.
- Ledger/NAV effect: NAV falls through the inventory lot but the ledger and P&L do not; the balance sheet cannot reconcile lot totals to the inventory account.
- Evidence class: source-verified.
- Severity: Medium.
- Exact fix: post one balanced `losses` debit / `inventory` credit per Night for the spoilage loss value behind a lot/day once key, or document and enforce shrink as an explicit non-ledger adjustment in the inventory invariant.
- Regressions:
  - Positive: one Night of barn rot posts exactly lost kg x value.
  - Negative: replaying the same Night posts nothing additional.

### F-07-07 - Medium - Mulcher cover termination is refused on a whole-field stand by its empty crop scope

- File/symbol: `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` lines 519-556; `src/farmbench/catalog/data/equipment.json` mulcher `crop_scope: []`; `src/farmbench/engine/machinery.ts#headerCoversCrop` (`cropScope.includes(cropId)`).
- Persisted before/after: a `terminate_crop` order on a field with a whole-field `cover_mix` stand resolves cropId `cover_mix`; the mulcher's empty scope does not include it, so the order cannot activate with the mulcher even though the catalog lists `terminate_cover`. A forage cutter (scope alfalfa, cover_mix) can.
- Ledger/NAV effect: the paid termination and its N credit/residue return are delayed or lost; the cover persists.
- Evidence class: source-verified.
- Severity: Medium.
- Exact fix: treat an empty `crop_scope` as unscoped for `terminate_cover`/`mulch`, or publish the cover ids on the mulcher row; keep refusing a genuinely wrong scoped implement.
- Regressions:
  - Positive: a mulcher activates `terminate_cover` on a cover-mix stand and banks the N credit.
  - Negative: a machine without the `terminate_cover` capability still refuses.

### F-07-08 - Medium - Mulcher calibration is charged but has no consequence

- File/symbol: `src/farmbench/engine/calibration.ts#mulcherCalibrationLossPct` (line 152) has no caller; `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` has no `mulch` branch.
- Persisted before/after: `calibrate_equipment {kind:'mulcher'}` stamps `calibrationDays.mulcher` and charges work hours, but a mulch pass incorporates residue identically whether the stamp is fresh or a year old.
- Ledger/NAV effect: the calibration cost is paid with no return; no quality or residue difference.
- Evidence class: source-verified.
- Severity: Medium.
- Exact fix: consume `mulcherCalibrationLossPct` in the mulch completion residue factor (`src/farmbench/engine/crop-operations.ts:2103-2165`) with a notice and a once stamp.
- Regressions:
  - Positive: a calibrated mulcher incorporates the full residue factor.
  - Negative: an overdue mulcher loses the bounded 5% once and cannot lose it twice.

### F-07-09 - Medium - `cleanStorageStructure` has no caller; no paid cleanup recovery

- File/symbol: `src/farmbench/engine/infrastructure-assets.ts#cleanStorageStructure` (line 2209) is referenced only inside a notice string (line 2447).
- Persisted before/after: after a storage dust explosion the notice tells the agent to clean, but no tool reaches the helper, so structure condition and lot damage stay.
- Ledger/NAV effect: the 7,500c cleanup is never posted, and the structure keeps its lowered condition/resale.
- Evidence class: source-verified.
- Severity: Medium.
- Exact fix: expose it through `manage_storage` (for example `action=clean_structure`) with the published cost behind a once key, or call it from the post-explosion response.
- Regressions:
  - Positive: a damaged structure cleans for the posted cost once and its condition recovers.
  - Negative: a second call is a no-op with no second charge.

### F-07-10 - Medium - Custom-hire replacement is a quote only; contractor baling performs no work

- File/symbol: `src/farmbench/engine/shop.ts#quoteCustomHireReplacement` (line 592), `#quoteRepairReplacementCover` (line 703, callers only the readouts at lines 403 and 539), `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable` (line 1902). `src/farmbench/tools/registry/machinery/hire-contractor.ts` baling is recorded-only (tool description: "`baling`, `hauling` and `trucking` are recorded-only").
- Persisted before/after: after a baler breakdown the agent sees a priced cover quote and a Night alert, but no tool spends it, records a window or produces a forage lot; a booked baling contractor charges crew-days without curing or baling.
- Ledger/NAV effect: no cash moves for the cover; the windrow stays exposed and can lose quality to delay/rain.
- Evidence class: source-verified.
- Severity: Medium.
- Exact fix: add a settling action (`manage_shop action=hire_replacement` or machinery) that posts the fee, records the window once, and lets the forage order complete through the contractor; or make a baling contractor booking settle the forage operation.
- Regressions:
  - Positive: a mid-window breakdown plus a paid cover still produces a bale, with the cover fee posted once.
  - Negative: no free crew-days refuses the cover with no phantom capacity.

### F-07-11 - Medium - Combustion-risk alert is absent from the observation

- File/symbol: `src/farmbench/engine/forage.ts#forageAlerts` (line 1682) has one caller, `src/farmbench/tools/registry-work-order-forage.ts:337` (status). `src/farmbench/engine/observe.ts` builds its forage block (lines 568-595) without lots or alerts. `lat.md/crops.md` says `forageAlerts` feeds `buildObservation` (committed-artifact claim not matched by source).
- Persisted before/after: a high-risk bale is invisible in `get_observation`; the agent must know to call `manage_forage status` or wait for a combustion notice after loss.
- Ledger/NAV effect: none directly; it removes the pre-loss warning that gate 6 requires.
- Evidence class: source-verified.
- Severity: Medium.
- Exact fix: project `forageAlerts` into `buildObservation` (alerts or the forage block) with `enablingTool: manage_forage`; correct the lat.md sentence if tool-only is deliberate.
- Regressions:
  - Positive: a 21% bale yields a high-severity combustion alert in `get_observation`.
  - Negative: a dry bale yields none.

### F-07-12 - Medium - No operation-specific mulcher/roller safety hazard

- File/symbol: `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` mulch (lines 2103-2165) and roll (lines 2166-2315) never record a safety incident. The only injury roll is the generic worker-night roll in `src/farmbench/engine/labor-system.ts` (line 287), and `ppeHazardFactor` only discounts breakdown probability (`src/farmbench/engine/machinery-system.ts:425-426`).
- Persisted before/after: a stone strike under a mulcher or a tip/pinch event leaves no incident, no injury days and no availability loss; only a generic machine breakdown can occur.
- Ledger/NAV effect: no comp claim, no downtime beyond breakdown.
- Evidence class: source-verified.
- Severity: Medium.
- Exact fix: add a bounded seeded injury/stone-throw hazard on mulch completion (PPE and training factors) that records a safety incident and availability loss, and a bale-handling exposure on bale completion.
- Regressions:
  - Positive: a trained, PPE-equipped operator has a lower hazard and any incident records once.
  - Negative: a stone strike on a stony field records one incident and one repair, not one per tick.

### F-07-13 - Low - `forageGradeAfterRain` has no caller

- File/symbol: `src/farmbench/engine/harvest.ts#forageGradeAfterRain` (line 592).
- Persisted before/after: rain grade loss is implemented through windrow quality loss and `harvestQualityOverlay` `rainDamagePct` (`src/farmbench/engine/forage.ts:1156`); this helper neither reads nor writes state.
- Ledger/NAV effect: none.
- Evidence class: source-verified.
- Severity: Low.
- Exact fix: delete it, or use it as the single grade step in the bale path instead of the implicit quality loss.
- Regressions:
  - Positive: a rained windrow grade steps down exactly one step through whichever authority is kept.
  - Negative: a dry windrow keeps its grade.

### F-07-14 - Low - `setPastureAcres` has no caller

- File/symbol: `src/farmbench/engine/forage.ts#setPastureAcres` (line 173). `manage_pasture` writes `pastureAcres` directly (`src/farmbench/tools/registry/housing.ts:1037-1069`).
- Persisted before/after: none - the tool path already persists pasture acres; the exported helper is dead.
- Ledger/NAV effect: none.
- Evidence class: source-verified.
- Severity: Low.
- Exact fix: route `manage_pasture` through the helper or delete it so one authority writes pasture acres.
- Regressions:
  - Positive: a pasture assignment is clamped to field acres through the shared helper.
  - Negative: an over-deeded request is refused or clamped, never inventing land.

### F-07-15 - Low - `manage_forage status` omits storage headroom

- File/symbol: `src/farmbench/tools/registry-work-order-forage.ts` status bands (lines 350-357) publish monthly loss and cost only; `FORAGE_STORAGE_CAPACITY_KG` appears only on a `STORAGE_FULL` refusal (`src/farmbench/engine/forage.ts:1108-1114`).
- Persisted before/after: none; the readout simply cannot show how much bale capacity remains.
- Ledger/NAV effect: none directly; a bale may be attempted into a full store and refused.
- Evidence class: source-verified.
- Severity: Low.
- Exact fix: publish `capacityKg`, `occupiedKg` and `availableKg` per storage kind in the status bands, from the same occupancy derivation as the refusal.
- Regressions:
  - Positive: status headroom equals the refusal's `availableKg`.
  - Negative: after a sale, status headroom rises and no phantom capacity appears.

### F-07-16 - Low - Emergency feed purchase ignores cash

- File/symbol: `src/farmbench/engine/forage.ts#applyForageBudgetClosure` (lines 692-770) posts an inventory debit / cash credit without a cash check; `#setForageBudget` only validates safe integers (lines 1479-1521).
- Persisted before/after: a budget shortfall buys hay/silage even with zero cash, driving cash negative at Night.
- Ledger/NAV effect: inventory rises and cash falls by the same amount; NAV is roughly neutral but solvency can cross the bankruptcy gate.
- Evidence class: source-verified.
- Severity: Low.
- Exact fix: cap the purchase by available cash/operating line or refuse with a notice instead of posting negative cash.
- Regressions:
  - Positive: sufficient cash buys the shortfall once.
  - Negative: no cash produces a notice and no negative balance.

### F-07-17 - Low - All four forage implements are non-opening

- File/symbol: `src/farmbench/catalog/data/equipment.json` `starting_fleet` versus the baler/cutter/roller/mulcher rows.
- Persisted before/after: a fresh run has no forage chain until acquisition; every trigger above is acquisition-gated.
- Ledger/NAV effect: purchase capital and lead time before any forage revenue.
- Evidence class: committed-artifact (catalog) plus source-verified opening state.
- Severity: Low.
- Exact fix: none required if the fleet design is intended; disclose it (done) or add a used forage row to a scenario variant.
- Regressions:
  - Positive: after buying a cutter and baler with a 75 hp tractor, `mow_forage` and `bale_forage` activate.
  - Negative: before purchase, the order cannot bind a capable implement.

### F-07-18 - Medium - Repeated lab tests on the same lot compound its value

- File/symbol: `src/farmbench/engine/forage.ts#testForageLot` (lines 1416-1469) and `#advanceForageNight` RFV revaluation (lines 915-938).
- Caller chain: `manage_forage {action:'test', lotId}` twice on the same live lot is accepted (only the global pending cap of 24 is checked). Each resolved test recomputes `rfvFactor = clamp(rfv/100, 0.6, 1.2)` and multiplies the already-revalued `lot.valueCentsPerKg`, so two good tests can compound x1.2 x1.2 above the published band, and two poor tests compound downward.
- Persisted before/after: before, one test pending. After, two test records with the same `lotId`; on resolution the inventory `testedRfv` and value are overwritten twice.
- Ledger/NAV: 4,500c paid per test; lot NAV can move outside the single-test [0.6,1.2] band.
- Evidence class: source-verified.
- Severity: Medium.
- Exact fix: refuse a second pending test for a lot (`PRECONDITION_FAILED` with the existing pending test id), and apply the RFV factor to the original bale value (store a base value) rather than the current value.
- Regressions:
  - Positive: one test resolves and the lot moves inside the band exactly once.
  - Negative: a second test request while one is pending is refused with no second charge, and replaying the Night cannot apply the same RFV twice.
