# Digest C01 - machinery-equipment-core
Scope: 14 audits (entity-readiness/equipment). Severity totals: C0 H7 M42 L28 I0.
Audits digested: baler-hay-equipment, barn-and-machine-shed, beet-defoliator-lifter, bulk-milk-tank, chisel-plow-12ft, combine-class7, combine-class9, corn-header-8row, field-cultivator-15ft, flower-cutter, forage-cutter, fuel-tank-and-water-system, grain-bin-and-silo, grain-dryer

## Clusters
### K1. Opening fleet/structure NAV anchor is not the cash realisation (High, Medium; 5 findings across 5 audits)
- Root cause: Opening machines and structures are stamped at an anchor that bypasses the condition-scaled appraisal, so book NAV exceeds a same-day sale quote and the first condition write drops NAV with no cash event.
- Modules/files: scenario.ts (starting fleet/structure load), machinery.ts#withRecomputedResale, #realisticResaleValueCents, scoring.ts#structureNavBasisCents, #structureWriteDownCents, structures.ts#structureSaleGrossCents
- Representative findings: `combine-class7#C7-05` - starting resale cliff (~4.68M¢ drop on first wear); `corn-header-8row#GH-04` - opening NAV anchor exceeds the immediate sale quote; `barn-and-machine-shed#BS-02` - opening NAV anchors exceed cash realisation; `fuel-tank-and-water-system#FS-03` - opening NAV anchors exceed the cash realisation
- Fix sketch: Stamp opening assets through the appraisal/`withRecomputedResale` (or a full-condition basis) and invariant-check `resaleValueCents == realisticResaleValueCents(...)` at load; price NAV from the condition-scaled disposal basis net of settlement.
- Acceptance: opening NAV equals the net sale quote and one wear tick changes NAV by the wear delta only; a storm-damaged barn/tank/bin values below a sound one in both views.
- Priority: P0 - C7-05 is a multi-million-cent phantom NAV and the same defect recurs on every opening asset.

### K2. Structure records and infrastructure assets are separate, unlinked namespaces (High, Medium; 4 findings across 2 audits)
- Root cause: The opening barn/bin is a StructureState while failure assets are infrastructure assets with distinct ids; links are optional and consumers fall back to `assetId = structureId`, so failed assets are invisible to spoilage and `Math.max` undercounts when both fail.
- Modules/files: scenario.ts (structure vs asset creation), infrastructure-assets.ts#failedStorageSpoilageFactor, #machineStormSheltered, machinery-system.ts#layUpCoverActive, state/invariants.ts, housing.ts
- Representative findings: `grain-bin-and-silo#GB-04` - opening hopper bin is not linked to its failure assets; `grain-bin-and-silo#GB-05` - the silo has no storage structure; `barn-and-machine-shed#BS-04` - failed-barn seams undercount (Math.max); `barn-and-machine-shed#BS-01` - shelter credit is partially rechecked; a bare laidUp stamp is spared
- Fix sketch: Give each structure an explicit shared physical id/`infrastructureAssetId` (and a silo StructureState), require a live serviceable reference for shelter credit, and sum or dedupe the two failure counts.
- Acceptance: one failed structure barn plus one failed asset barn removes 40 head, and a failed `grain_bin` raises the Night spoilage multiplier to 1.25 with `STRUCTURE_FAILED`; a sound barn leaves the herd undisturbed.
- Priority: P1 - published failure consequences are unreachable and capacity math is wrong.

### K3. Dryer is not a first-class asset (High, Medium; 3 findings across 1 audit)
- Root cause: `state.dryer` has no acquisition, disposal or NAV path, no wear/breakdown caller, and is not a repair or weather-exposed asset kind; the bought controller idles and drying runs on a provisional fallback.
- Modules/files: state/types.ts#DryerAssetState, storage.ts (`dry_batch`, `refuel_dryer`), infrastructure-assets.ts#serviceDryer, machinery.ts#dryerResaleValueCents/#withDryerDisposed, automation-effects.ts#autoGrainDrying, scoring.ts
- Representative findings: `grain-dryer#GD-06` - the dryer fixed asset cannot be acquired, sold or valued; `grain-dryer#GD-05` - no dryer wear, breakdown or service caller; `grain-dryer#GD-07` - no public repair/service and no weather/flood exposure
- Fix sketch: Model the dryer as an infrastructure asset kind with build/buy, disposal, NAV/observation, wear, breakdown, repair and storm/flood branches; require it for the controller.
- Acceptance: buying sets `state.dryer` and the controller dries at Night; many batches lower condition and a service restores it; selling posts net proceeds once and removes asset + controller.
- Priority: P1 - the whole dryer/automation loop is unwired.

### K4. Machine capability/identity resolved from catalog labels, not the bound fleet machine (High, Low; 2 findings across 2 audits)
- Root cause: Header binding is catalog-only (no owned/delivered record, no lead, no wear) and delivered calibration maps capability `harvest` to kind `combine` regardless of the machine's actual kind.
- Modules/files: machinery-configure.ts, registry-work-order-activation.ts, scheduler/machine-capability.ts, machinery-system.ts#workingHeaderMachineId, registry/machinery.ts#deliveredCalibrationDays
- Representative findings: `corn-header-8row#GH-09` - header bound without an owned, delivered fleet record; `flower-cutter#FC-L1` - mower stamped with combine calibration at purchase
- Fix sketch: Resolve the header against `state.machinery.machines` (machineId/equipmentId), require delivered and serviceable with structured refusals, and derive calibration kind from catalog `kind` before the capability fallback.
- Acceptance: an owned delivered header binds, stamps the combine and wears; a catalog-only id is refused with no activation; a flower cutter is stamped `calibrationDays.mower` while a combine stays `combine`.
- Priority: P1 - capital and wear are bypassed.

### K5. `cut_flowers` is an advertised but unsettled operation; the specialty hangs off it (High, Medium; 2 findings across 1 audit)
- Root cause: `WORK_ORDER_OPERATIONS` and `SPECIALTY_FOR_OPERATION` advertise `cut_flowers`, but `applyFieldOperationCompletion` has no branch and `machineCapabilityVerdict` does not crop-scope it, so the order completes with no lot, grade, labour or refusal; the real cut settles as `harvest` under the generic `machine_operator` specialty.
- Modules/files: scheduler/work-orders.ts#WORK_ORDER_OPERATIONS, scheduler/index.ts#SPECIALTY_FOR_OPERATION, capacity.ts#HAND_HARVEST_LABOUR, crop-operations.ts#applyFieldOperationCompletion, machine-capability.ts#machineCapabilityVerdict, workforce.ts#WORKER_SPECIALTIES
- Representative findings: `flower-cutter#FC-H1` - `cut_flowers` has no crop-scope gate and no settlement; `flower-cutter#FC-M2` - the settled flower operation requires the generic machine-operator specialty
- Fix sketch: Route `cut_flowers` through the flower harvest settlement (cooler, labour, lot) and add it to `cropScopedOperation`, or remove it and map flower cutting to `harvest`; resolve specialty per operation and crop.
- Acceptance: a `cut_flowers` order on a bloom-window stand books a bunch lot and cut labour, while the same order on corn is refused `CROP_SCOPE_MISMATCH`; a flower harvest with a `flower_cutter` specialist is accepted and one without is refused with hire/train guidance.
- Priority: P1 - a dead advertised operation plus a specialty attached to it.

### K6. Yard fuel/water utilities are constants, not persisted assets, and cannot be rebuilt (High, Medium; 2 findings across 1 audit)
- Root cause: The yard fuel gate uses `YARD_TANK_CAPACITY_L` and never reads `state.structures.fuel_tank` (existence, condition, capacity); delivering into a sold or zero-condition tank can trip `assertStorageAssignments`, and no build tool exists for `fuel_tank`/`water_system`, so a sale is irreversible.
- Modules/files: machinery.ts#YARD_TANK_CAPACITY_L, machinery-logistics.ts (TANK_CAPACITY, scheduleFuelDelivery), machinery-system.ts#deliverDueFuel, structures.ts#build_structure, infrastructure.ts#register_infrastructure_asset
- Representative findings: `fuel-tank-and-water-system#FS-01` - yard fuel capacity/condition come from constants, not the persisted tank; `fuel-tank-and-water-system#FS-04` - the utilities cannot be rebuilt
- Fix sketch: Resolve the tank structure in both paths, refuse with a specific code and enabling tool when absent/failed, cap at persisted capacity, and add both kinds to build specs (or refuse their sale with a rebuild-capable tool).
- Acceptance: after tank sale `refuel` refuses before scheduling anything; a sound tank accepts 2,000 L and refuses 2,001 L; a sale-then-build restores deliveries while a duplicate build is refused.
- Priority: P1 - a harness-level invariant failure and an irreversible sale.

### K7. Used purchase posts day-0 NAV far below the price (Medium; 7 findings across 7 audits)
- Root cause: Used listing prices are not derived from the appraisal basis; `realisticResaleValueCents` applies wear, age and dealer haircut to full-condition value, so day-0 NAV books at roughly half the price paid.
- Modules/files: machinery.ts#realisticResaleValueCents, registry/machinery.ts#buy_machine, transaction-friction.ts#appraisalResaleCents, equipment.json
- Representative findings: `baler-hay-equipment#USED-BASIS` - used baler NAV far below price; `beet-defoliator-lifter#USED-BASIS` - used beet-set NAV under half its price; `combine-class7#C7-01` - used purchase posts day-0 NAV far below price; `forage-cutter#USED-BASIS` - used cutter NAV under half its price
- Fix sketch: Price used units from the appraisal basis plus a stated margin (or mint a consistent condition/`fullConditionValueCents`) and disclose the write-down before the debit.
- Acceptance: day-0 NAV is within the declared dealer margin of the price paid; leased units stay NAV 0 and no used flip mints NAV.
- Priority: P1 - silent capital loss on every used purchase.

### K8. Cold-exposure annual cap absent (Medium, Low; 8 findings across 8 audits)
- Root cause: The Night pass keeps charging 8%-capped cold exposure past any sixth night, damped only by `coldExposureCount`; no persisted annual counter or refusal exists.
- Modules/files: machinery-system.ts#applyMachineColdExposure, machinery.ts#machineColdExposureLossPct
- Representative findings: `baler-hay-equipment#COLD-EXPOSURE-CAP` - six-night annual cap absent; `combine-class7#C7-03` - no annual cold-exposure cap; `chisel-plow-12ft#COLD-EXPOSURE-CAP` - six-night annual cap absent; `bulk-milk-tank#BT-F03` - no hard six-night annual cap
- Fix sketch: Persist charged-night count per machine-year, zero the charge at `coldExposureCount >= 6`, reset at year rollover.
- Acceptance: night 7 charges zero and night 6 still charges, one charge per day; a laid-up machine charges zero.
- Priority: P1 - affects 8 of 14 audits; Medium in 7 and Low in bulk-milk-tank.

### K9. Harvest capacity/prerequisite gates are late or unit-blind (Medium; 4 findings across 4 audits)
- Root cause: Bale orders are created without a windrow-readiness check, mow/rake never consult storage, the full-clamp preflight sums only `capacityUnit === 'bu'` structures, and the flower cooler capacity gate is advisory while harvest books bunches anyway.
- Modules/files: registry-work-order-forage.ts, forage.ts (baleForage, beginForageCut, forageCutBlockReason), crop-completion-harvest.ts (448-500), infrastructure-assets.ts#flowerCoolerCapacityGate, crop-completion.ts
- Representative findings: `baler-hay-equipment#WET-WINDROW-FUEL` - a curing windrow burns fuel before the completion refusal; `forage-cutter#FORAGE-01` - full storage blocks baling, not mowing; `beet-defoliator-lifter#BEET-02` - full-clamp preflight covers bushel lots only; `flower-cutter#FC-M1` - cooler capacity is advisory
- Fix sketch: Gate or queue at order creation on `windrow.status === 'ready'`, surface storage headroom in mow/rake, make the preflight unit-aware (cwt root stores), and call `flowerCoolerCapacityGate` before booking the lot with `COOLER_FULL` and an enabling tool.
- Acceptance: a curing windrow queues with no fuel draw; a full store refuses/warns before the stand is consumed; a full clamp re-queues the beet lift with the stand intact; an over-capacity cut queues with the stand intact and no lot.
- Priority: P1 - resources are consumed before the refusal.

### K10. Routine service raises NAV beyond its cost (Medium; 2 findings across 2 audits)
- Root cause: `runScheduledMaintenance` restores condition and hence NAV, but service is priced by `machineMaintenanceCostCents`, not the condition-gain repair basis.
- Modules/files: machinery-system.ts#runScheduledMaintenance, machinery.ts#machineMaintenanceCostCents
- Representative findings: `combine-class7#C7-04` - routine service raises NAV far beyond its cost; `combine-class9#C9-04` - routine service raises NAV far beyond its cost
- Fix sketch: Price service from the condition-gain repair basis or cap restored condition.
- Acceptance: NAV gain <= posted service cost; service still resets both clocks.
- Priority: P1 - NAV inflation on a repeatable action.

### K11. Structure failure state not consumed by downstream service paths (Medium; 2 findings across 2 audits)
- Root cause: A failed barn with a herd inside raises no alert, eviction or welfare penalty (the 20-head loss is a move-time gate), and the water system is treated as failed only at condition <= 0 while every other consumer uses the shared 20% threshold.
- Modules/files: housing.ts (474-480, 796-801), livestock-welfare.ts, poultry.ts, water-operations.ts#waterSystemStatus, infrastructure-assets.ts#structureProvidesService, infrastructure-service.ts#STRUCTURE_FAILED_CONDITION_PCT
- Representative findings: `barn-and-machine-shed#BS-03` - a failed barn has no ongoing consequence for an already-housed herd; `fuel-tank-and-water-system#FS-02` - water-system failure threshold disagrees with the shared structure threshold
- Fix sketch: Evaluate usable capacity nightly/invariantly and flag or evict with a welfare penalty; use `structureProvidesService` or scale supply by condition/100.
- Acceptance: a failed barn with 20 head raises an alert and welfare penalty, and condition 10 yields zero stock water; a sound barn and condition 50 leave supply normal.
- Priority: P1 - a failed asset has no consequence for occupants.

### K12. Duplicate acquisition of a starting-fleet equipment id is not refused (Medium; 2 findings across 2 audits)
- Root cause: `duplicateEquipmentAcquisition` returns false when the id appears in `starting_fleet`, so a second unit shares one equipmentId.
- Modules/files: registry/machinery.ts#duplicateEquipmentAcquisition, equipment.json
- Representative findings: `chisel-plow-12ft#COMMON-01` - a second buy of a starting-fleet equipment id is not refused; `field-cultivator-15ft#COMMON-01` - same
- Fix sketch: Check owned machines regardless of the opening fleet, or document the duplicate as deliberate.
- Acceptance: a second chisel-plow buy returns `DUPLICATE_EQUIPMENT`; buying a different implement succeeds.
- Priority: P1 - catalog identity and per-machine state become ambiguous.

### K13. Combine/header loss inputs are stateless; header parameters unmodeled (Medium, Low; 4 findings across 1 audit)
- Root cause: Setting windows are a frozen literal duplicated in two loss authorities with no header-specific settings; lodging is recomputed from the day's weather at alert and settlement instead of a persisted stand state; the header adds no fuel load and a null engine-hour value becomes worked hours.
- Modules/files: machinery.ts#COMBINE_SETTING_WINDOWS/#combineRotorLossPct/#machineFuelBurnL/#applyMachineWear, harvest.ts#combineLossFromSettings, crop-completion-harvest.ts (817-838), observe-alerts.ts (1515-1545), machinery-system.ts (400-420, 775-794)
- Representative findings: `corn-header-8row#GH-01` - fixed setting windows; no corn-header-specific settings; `corn-header-8row#GH-03` - loss input is the day's weather, not a persisted stand condition; `corn-header-8row#GH-06` - header load does not change combine fuel burn; `corn-header-8row#GH-07` - a header acquires engine hours from wear
- Fix sketch: Persist per-model windows read by both functions, persist lodging on the stand, add a bounded published header-load uplift, and keep `engineHours` null for non-engine implements while tracking work hours.
- Acceptance: a stand lodged on day N is still priced on day N+2; a wider header raises L/h while no header leaves base; a header accrues work hours with null engine hours and no engine service.
- Priority: P2 - model completeness, no exploit.

### K14. Co-op contract is a price fallback, not a gate (Medium; 1 finding across 1 audit)
- Root cause: Unsigned sugar beet sells at the published 0.8x spot fallback; no refusal exists at lift or settlement.
- Modules/files: market-sale-paths.ts (655-658)
- Representative findings: `beet-defoliator-lifter#BEET-01` - co-op contract is a price fallback, not a gate
- Fix sketch: Either enforce the contract at lift and sale (`sign_contract` as enabling tool) or document the 0.8x fallback as intended in every readout.
- Acceptance: an unsigned sale is refused with an enabling contract tool and a signed sale settles at the contracted factor; no other crop's sale path changes.
- Priority: P2 - needs an owner decision (gate vs documented fallback).

### K15. Split authorities with dead branches (bale calibration, drying heat/damage) (Medium, Low; 4 findings across 2 audits)
- Root cause: Two paths compute the bale calibration consequence and the older one looks up a lot id forage never mints, no bale density/size settings exist on the lot, generic grain and dry bean heat-damage onsets are split across functions with a dead `dryingHeatShare` whose comment claims a 35 C default, and dryer burn is priced through the diesel delivered-fuel authority.
- Modules/files: forage.ts (1272-1281, 1042, 214-240), machinery-system.ts (1429-1471), drying.ts#MAX_DRYING_AIR_TEMP_C/#DRY_BEAN_MAX_DRYING_AIR_TEMP_C/#heatDamageShare/#dryerFuelCostCents, infrastructure.ts#dryingHeatShare, fuel-pricing.ts#fuelDeliveryCostCents
- Representative findings: `baler-hay-equipment#BALER-CAL-DUPLICATE` - two calibration consequences, one dead; `baler-hay-equipment#BALE-SETTINGS-ABSENT` - no bale density/size settings on the lot; `grain-dryer#GD-01` - split heat-damage onset and a dead, inconsistent helper; `grain-dryer#GD-08` - dryer burn is priced through the diesel delivered-fuel authority
- Fix sketch: Delete the dead branch or resolve the provenance lot id, persist bale density/size, name crop ceilings in readouts, delete or wire `dryingHeatShare`, and add a dryer/propane fuel product.
- Acceptance: one notice and one quality debit per calibrated bale; 40 C damages dry bean but not corn and 70 C damages both; a propane-only price change moves the dryer bill while a diesel-only shock does not.
- Priority: P2 - no exploit, but double-count risk and misleading authority.

### K16. Readouts disagree with or omit the authoritative values (Medium, Low; 5 findings across 3 audits)
- Root cause: Lots without a recorded temperature are gated at a fixed 25 C; bin-prep status reports absolute 180-day freshness while the shrink multiplier resets at the year boundary; `siloHeatingRiskLots` has no production caller; the bulk-tank observation omits fill/headroom; the diesel quote omits the fee and tiers applied at delivery.
- Modules/files: market-system.ts#PROVISIONAL_WARM_GRAIN_TEMP_C, drying.ts, bin-entry.ts, storage-logistics.ts#binPrepStampMatchesYear/#binPrepFreshDaysRemaining/#siloHeatingRiskLots, dairy-operations.ts#bulkTankObservation, machinery.ts#dieselQuoteCentsPerL, fuel-pricing.ts#fuelDeliveryCostCents
- Representative findings: `grain-bin-and-silo#GB-02` - fixed 25 C warm-grain assumption; `grain-bin-and-silo#GB-06` - prep freshness observation disagrees with the Night multiplier; `bulk-milk-tank#BT-F01` - tank fill/headroom absent from the primary observation; `fuel-tank-and-water-system#FS-05` - the published diesel quote omits fee and tier
- Fix sketch: Derive holding temperature from persisted metadata with provenance and a documented seasonal default, use one freshness rule in status and shrink, use or remove the dead helper, publish tank fill/capacity/headroom (no phantom zeros), and report a composed delivered cents/L.
- Acceptance: an aerated 8 C lot does not trip the 20 C gate; a late-season prep keeps the same freshness in status and shrink; a half-full tank reports 1,000/2,000/1,000 L and a 1,000 L order reports 135 c/L before the 5% discount.
- Priority: P2 - wrong-but-bounded readouts.

### K17. Cold wear constant and lay-up dead branch drift (Low; 11 findings across 8 audits)
- Root cause: `COLD_WEAR_MULTIPLIER` is 4 while the brief says 2, and `const automatic = true` makes the explicit lay-up request branch dead.
- Modules/files: machinery.ts#COLD_WEAR_MULTIPLIER, machinery-system.ts (453-456, #applyMachineLayUp 2477)
- Representative findings: `baler-hay-equipment#COLD-WEAR-VALUE` - prompt says cold wearFactor 2; source says 4; `combine-class7#C7-02` - cold wear factor is 4, not the brief's 2; `bulk-milk-tank#BT-F04` - `applyMachineLayUp` request branch unreachable; `forage-cutter#LAYUP-DEAD-BRANCH` - explicit lay-up branch unreachable
- Fix sketch: Settle one authority for the cold constant, and make `automatic` a real predicate or delete the branch and notice.
- Acceptance: freezing wear matches the documented constant and warm wear stays 0.5; with automatic lay-up off, requested units lay up and others notice.
- Priority: P2 - doc/constant mismatch and dead code.

### K18. Notices and docs claim effects that are not applied (Low; 6 findings across 5 audits)
- Root cause: Tyre notices list compaction effects that are never applied, the prompt names `repairStructureToolEntries` as the header repair path though it is structure-only, `binEntryAllowed` is misstated as a lot-intake gate, and residue/"flush" behavior is described differently from the source (residue is field state; the flush is a direct seedbank reduction).
- Modules/files: machinery-system.ts (1473-1483), machinery-repair.ts#repairStructureToolEntries, drying.ts#binEntryAllowed, lat.md/machinery-labor.md, crop-operations.ts (1580-1583, 1871, 1965, 2002), field-history.ts
- Representative findings: `combine-class7#C7-06` - tyre notice claims compaction that is not applied; `combine-class9#C9-05` - tyre notice claims compaction that is not applied; `corn-header-8row#GH-05` - `repairStructureToolEntries` is structure-only; `chisel-plow-12ft#RESIDUE-HISTORY-NUANCE` - residue is field state, not field history
- Fix sketch: Remove the compaction clause or apply a bounded effect; correct the docs and naming, or implement the described history.
- Acceptance: the notice lists only applied effects and overdue tyres still raise burn 8%; docs name `repair_machine` for headers and a full bin refuses intake while entry safety can be true.
- Priority: P2 - documentation only.

### K19. Untrafficable field is refused, not queued (Low; 2 findings across 2 audits)
- Root cause: Field work refuses an untrafficable order outright while the surrounding model queues other blocking conditions.
- Modules/files: registry/field-work.ts (195-205)
- Representative findings: `chisel-plow-12ft#TRAFFIC-REFUSAL-VS-QUEUE` - untrafficable field is refused, not queued; `field-cultivator-15ft#TRAFFIC-REFUSAL-VS-QUEUE` - same
- Fix sketch: Queue the order or document the refusal with an enabling tool.
- Acceptance: an untrafficable order is either queued with a reason or refused with a documented code and enabling tool.
- Priority: P2 - consistency/documentation.

### K20. Machine shelter footprint is per implement, not per machine (Low; 1 finding across 1 audit)
- Root cause: `SHED_SQ_FT_PER_IMPLEMENT` gives every machine the same slot; catalog dimensions are not read.
- Modules/files: machinery-logistics.ts (1633-1643)
- Representative findings: `barn-and-machine-shed#BS-05` - machine shelter footprint is per implement, not per machine size
- Fix sketch: Derive required square footage from the catalog row with the flat constant as fallback.
- Acceptance: a combine consumes more shed space than a header; no catalog dimensions still applies the flat slot.
- Priority: P2 - low-impact capacity modeling.

## Cross-cutting root causes
- Resale/NAV basis is not one authority - K1, K7, K10 (plus K3: the dryer is absent from NAV).
- The cold path owns the cap, the wear constant and the dead lay-up branch - K8, K17.
- Capability and identity are trusted from catalog labels instead of the bound fleet machine - K4, K12.
- Structure vs infrastructure-asset records are separate namespaces - K2, K6, K11.
- Advertised effect not applied, or dead branch - K5, K15, K16, K18, K20.
- Prerequisite/capacity gates fire after resources are consumed - K9.

## Backlog overlap hints
- machinery / machinery-repair - likely overlaps CORE_BACKLOG modules: B288/B292/B296 (wear, fuel, service), B328/B336/B343 (repair quotes, depreciation, auction), B014 (construction/wear math), B819 (cold-start penalties), B321 (lay-up fee), B406 (laid-up storm path), B801 (calibration and cold-start state).
- scoring / NAV - B396 (resale anchors vs cash realisation), B477/B481/B493 (NAV from one authority), B629/B632/B635, B1030/B1038/B1040 (condition, depreciation, NAV buckets).
- storage-logistics / drying - B238/B244 (drying, heat damage, storage rot), B394 (spoilage/heating), B395 (fixed 25 C silo assumption), B399 (failed-structure spoilage), B378 (full storage blocks mowing/raking), B084/B929 (bin capacity/aeration), B083/B211/B401/B402/B403/B917/B919/B928 (dryer).
- flower-enterprise / labour-system - B263/B267 (bunch unit, cooler), B419/B453 (cooler asset NAV), B514/B597/B598/B861 (cut work order, capacity).
- machinery (header/combine) - B303/B388/B391 (header loss, settings windows), B225 (header crop scope).
- beet / co-op - B386 (missing co-op contract as gate or fallback), B251 (cooperative settlement).
- fuel / input-market - B326 (mixer tank default), B559/B560/B562 (diesel price, tank capacity, shocks), B322 (pump/yard tank).

## Context notes
- Richest audits: corn-header-8row (8 findings, 4 Low), grain-bin-and-silo (6, 2 High), combine-class7 (6 incl. the only quantified High, ~4.68M¢ NAV drop), grain-dryer (5, whole asset gap), fuel-tank-and-water-system (5, harness-level invariant failure), baler-hay-equipment and beet-defoliator-lifter (6 each with stage tables).
- All C01 findings are static source re-derivations; no audit ran a runtime probe, so quantified drops and invariant failures are arithmetic/read-path claims, not reproduced. Profit/repeatability is "Not verifiable" in baler, beet, chisel, field-cultivator and forage-cutter.
- Shared finding ids across audits (count each defect once): USED-BASIS, COLD-EXPOSURE-CAP, COLD-WEAR-VALUE, LAYUP-DEAD-BRANCH, COMMON-01, TRAFFIC-REFUSAL-VS-QUEUE.
- Severity inconsistency: COLD-EXPOSURE-CAP is Medium in 7 audits but Low in bulk-milk-tank (BT-F03); COMMON-01 appears only in chisel-plow and field-cultivator though both are starting-fleet ids - coverage elsewhere is unconfirmed.
- Line-ref inconsistency: `realisticResaleValueCents` is cited at machinery.ts:618-634, 1189-1213 and 598-640 across audits - recheck before patching.
- Stale claims marked resolved: flower-cutter's "no flower_cutter entry exists" premise (catalog entry exists); CAP-OBS in chisel-plow and field-cultivator (equipmentCatalog now projects workingWidthM/workingSpeedKph/acresPerHour).
- Owner decisions needed: BEET-01 (contract gate vs documented fallback), cold wear constant 2 vs 4, whether bulk-tank fill belongs in the primary observation, dryer as an asset kind, and whether duplicate starting-fleet purchases are deliberate.
