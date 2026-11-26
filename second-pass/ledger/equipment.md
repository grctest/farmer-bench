# Equipment findings ledger — Phase 0 second pass

This ledger classifies every finding section in the 38 `entity-readiness/equipment/*/findings-and-fixes.md` files against the **current** `src/farmbench/` implementation and the matching `tests/unit/entity-readiness/equipment-<entity>.test.ts`. A finding is `implemented` when the fix proposed in its Fix paragraph is visibly present in source (gate, persisted state, settlement, or observation) and is covered by or consistent with its test; `partial` when a named sub-fix is missing; `deferred` when no meaningful implementation exists. Evidence cites the current file:symbol that governs the behavior (`T` = the matching entity test names that finding). Fixes already applied by peers count as implemented; where an equivalent mechanism exists under a different name, that mechanism is cited. No source, test, catalog, config, or `lat.md/` file was modified to produce this ledger.

| entity | finding ID | severity | status | exact file:symbol evidence | if partial/deferred: reason and concrete next action |
|---|---|---|---|---|---|
| baler-hay-equipment | BALER-001 | Critical | implemented | src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict; T | — |
| baler-hay-equipment | BALER-002 | High | deferred | src/farmbench/tools/registry/machinery.ts#hire_contractor | hire_contractor maps baling→bale_straw (machinery.ts:2446) but the completion block (machinery.ts:2638-2760) only calls harvest/spray/till/haul settlement; no hay/straw lot is minted. Next: invasive — add a baling completion branch calling applyForageWorkOrderCompletion. |
| baler-hay-equipment | BALER-003 | Critical | implemented | src/farmbench/engine/forage.ts#combustionRiskPct; T | — |
| baler-hay-equipment | BALER-004 | High | implemented | src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder; T | — |
| baler-hay-equipment | BALER-005 | High | implemented | src/farmbench/engine/markets.ts#spotQuoteForLot + src/farmbench/tools/registry/markets.ts#sell_forage; T | — |
| baler-hay-equipment | BALER-006 | Critical | implemented | src/farmbench/engine/machinery-system.ts#applyMachineColdExposure; T | — |
| baler-hay-equipment | BALER-007 | High | implemented | src/farmbench/engine/machinery-system.ts#createMachinerySystem; T | — |
| baler-hay-equipment | BALER-008 | High | implemented | src/farmbench/tools/registry/machinery-repair.ts#repair_machine; T | — |
| baler-hay-equipment | BALER-009 | Medium | deferred | tools/registry/machinery-logistics.ts#calibrateToolEntry + engine/crop-completion.ts#applyCropWorkOrderCompletion | No baler calibration kind and no persisted baleDensityPct/baleSizeKg (calibrationKindsForMachine machinery-logistics.ts:76-90; ForageLotRecord forage.ts:135-210). Next: catalog + invasive — add kind, interval, settings and bale quantity/value consequences. |
| baler-hay-equipment | BALER-010 | Medium | implemented | src/farmbench/engine/forage.ts#baleForage; T | — |
| baler-hay-equipment | BALER-011 | Medium | implemented | engine/forage.ts#forageCutWindow; T | — |
| baler-hay-equipment | BALER-012 | Medium | implemented | src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder; T | — |
| baler-hay-equipment | BALER-013 | Medium | partial | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents | Windrow moisture/quality drives bale value (forage.ts#baleForage:647-662) but no machine-condition or completed-work-fraction factor is threaded from scheduler settlement into applyForageWorkOrderCompletion. Next: invasive. |
| baler-hay-equipment | BALER-014 | Medium | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation; T | — |
| baler-hay-equipment | BALER-015 | Low | implemented | src/farmbench/engine/forage.ts#FORAGE_CROPS (safeMoistureBandPct/cutMoistureBandPct); T | — |
| baler-hay-equipment | BALER-016 | Low | implemented | src/farmbench/tools/input-schema-fallbacks.json#options; T | — |
| baler-hay-equipment | BALER-017 | Low | implemented | src/farmbench/engine/machinery.ts#machineWorkRateFactor + #machineGrounded; T | — |
| baler-hay-equipment | BALER-018 | Low | implemented | src/farmbench/tools/registry/machinery-auction.ts#relistMachineAuction (fee disclosed at relist); T | — |
| baler-hay-equipment | BALER-019 | Medium | partial | engine/machinery-system.ts#createMachinerySystem + engine/machinery-system.ts#workingMachineId + engine/machinery.ts#applyMachineWear | forageBaleBlockedNotice is emitted on a blocked bale (forage.ts:920) but the order is not reverted to resumable and the tick fuel/wear posting is not credited. Next: invasive — return a structured block result consumed by runScheduler. |
| barn-and-machine-shed | BMS-01 | Critical | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| barn-and-machine-shed | BMS-02 | Critical | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| barn-and-machine-shed | BMS-03 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (MACHINE_LAID_UP) + tools/registry/machinery-logistics.ts#layUpToolEntry (unlay_machine); T | — |
| barn-and-machine-shed | BMS-04 | High | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| barn-and-machine-shed | BMS-05 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (MACHINE_LAID_UP) + tools/registry/machinery-logistics.ts#layUpToolEntry (unlay_machine); T | — |
| barn-and-machine-shed | BMS-06 | High | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| barn-and-machine-shed | BMS-07 | Medium | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| barn-and-machine-shed | BMS-08 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (MACHINE_LAID_UP) + tools/registry/machinery-logistics.ts#layUpToolEntry (unlay_machine); T | — |
| barn-and-machine-shed | BMS-09 | Medium | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| barn-and-machine-shed | BMS-10 | Medium | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| barn-and-machine-shed | BMS-11 | Low | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema; T | — |
| barn-and-machine-shed | BMS-12 | Low | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| barn-and-machine-shed | BMS-13 | Low | implemented | engine/machinery.ts#withRecomputedResale + tools/registry/structures.ts#structuresToolEntries; T | — |
| beet-defoliator-lifter | BDL-001 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| beet-defoliator-lifter | BDL-002 | High | partial | src/farmbench/engine/observe-alerts.ts#enablingTool; T | Lead-time window check is live (machinery.ts#equipmentDeliveryCheck:154) and hasOpenContractForCrop is used at crop-completion.ts:1440, but sugar_beet settlement still takes the priced 0.8x fallback; no NO_COOP_CONTRACT settlement gate or published alert. Next: invasive (or doc-only disclosure of the fallback). |
| beet-defoliator-lifter | BDL-003 | High | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| beet-defoliator-lifter | BDL-004 | High | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation | — |
| beet-defoliator-lifter | BDL-005 | High | implemented | engine/machinery.ts#machineWorkRateFactor + engine/machinery.ts#machineGrounded | — |
| beet-defoliator-lifter | BDL-006 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (MACHINE_LAID_UP) + tools/registry/machinery-logistics.ts#layUpToolEntry (unlay_machine); T | — |
| beet-defoliator-lifter | BDL-007 | Medium | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| beet-defoliator-lifter | BDL-008 | Medium | implemented | engine/machinery.ts#machineServiceOverdue + engine/machinery-system.ts#applyMachineOdometer | — |
| beet-defoliator-lifter | BDL-009 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| beet-defoliator-lifter | BDL-010 | Medium | deferred | no defoliatorHeightCm/lifterDepthCm/cleanerSetting symbol in src/farmbench | No defoliatorHeightCm/lifterDepthCm/cleanerSetting or specialist_harvest calibration seam anywhere in src/farmbench. Next: doc-only/catalog decision — either add a bounded specialist setting or document honest absence. |
| beet-defoliator-lifter | BDL-011 | Low | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE) | — |
| beet-defoliator-lifter | BDL-012 | Low | implemented | engine/calibration.ts:2 | — |
| beet-defoliator-lifter | BDL-013 | Low | implemented | tools/registry/machinery.ts#buy_machine + engine/machinery.ts#realisticResaleValueCents | — |
| bulk-milk-tank | BT-01 | Critical | implemented | engine/machinery.ts#machineWorkRateFactor + engine/machinery.ts#machineGrounded; T | — |
| bulk-milk-tank | BT-02 | Critical | implemented | src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead; T | — |
| bulk-milk-tank | BT-03 | High | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| bulk-milk-tank | BT-04 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| bulk-milk-tank | BT-05 | High | implemented | engine/machinery.ts#machineMaintenanceCostCents + engine/machinery-system.ts#runScheduledMaintenance; T | — |
| bulk-milk-tank | BT-06 | High | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| bulk-milk-tank | BT-07 | High | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| bulk-milk-tank | BT-08 | High | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| bulk-milk-tank | BT-09 | Medium | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema; T | — |
| bulk-milk-tank | BT-10 | Medium | implemented | tools/registry/machinery-repair.ts#repairToolEntries | — |
| bulk-milk-tank | BT-11 | Medium | deferred | src/farmbench/engine/machinery.ts#machineAgeYears:1435 (engine-hours basis; note at :1432) | Auction age still comes from engine hours via machineAgeYears (machinery.ts:1435; explicit follow-up note at :1432); no persisted acquisition year/day. Next: invasive — stamp acquisition date on buy/lease and use calendar age. |
| bulk-milk-tank | BT-12 | Medium | implemented | engine/machinery-system.ts#applyMachineColdExposure (tankless winterExposureEligible) | — |
| bulk-milk-tank | BT-13 | Medium | implemented | engine/machinery.ts#machineServiceOverdue + engine/machinery-system.ts#applyMachineOdometer + engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE | — |
| bulk-milk-tank | BT-14 | Low | implemented | engine/equipment-acquisition.ts#machineTierAllowedFor + tools/registry/machinery.ts#buy_machine:851 | — |
| chisel-plow-12ft | CP12-001 | Critical | implemented | engine/machinery.ts#withRecomputedResale + tools/registry/machinery.ts#machineryToolEntries (get_machinery_status); T | — |
| chisel-plow-12ft | CP12-002 | Critical | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| chisel-plow-12ft | CP12-003 | High | implemented | engine/machinery.ts#machineWorkRateFactor + engine/machinery.ts#machineGrounded; T | — |
| chisel-plow-12ft | CP12-004 | High | implemented | engine/crop-operations.ts#applyFieldOperationCompletion (tillDepthCm/passes); T | — |
| chisel-plow-12ft | CP12-005 | High | implemented | engine/machinery-system.ts#applyMachineColdExposure; T | — |
| chisel-plow-12ft | CP12-006 | High | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| chisel-plow-12ft | CP12-007 | High | implemented | tools/registry/machinery-repair.ts#repairToolEntries; T | — |
| chisel-plow-12ft | CP12-008 | High | implemented | engine/machinery.ts#machineMaintenanceCostCents + engine/machinery-system.ts#runScheduledMaintenance; T | — |
| chisel-plow-12ft | CP12-009 | Medium | implemented | tools/registry/machinery-configure.ts#configureMachineToolEntry + engine/scheduler/index.ts#runScheduler (switchHoursPending); T | — |
| chisel-plow-12ft | CP12-010 | Medium | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation; T | — |
| chisel-plow-12ft | CP12-011 | Medium | implemented | engine/machinery.ts#machineServiceOverdue + engine/machinery-system.ts#applyMachineOdometer; T | — |
| chisel-plow-12ft | CP12-012 | Medium | implemented | engine/machinery-system.ts#createMachinerySystem + engine/machinery-system.ts#workingMachineId + engine/machinery.ts#applyMachineWear; T | — |
| chisel-plow-12ft | CP12-013 | Medium | implemented | engine/machinery-system.ts#applyMachineColdExposure (withRecomputedResale; tankless via sprayerWaterFreezeRisk); T | — |
| chisel-plow-12ft | CP12-014 | Medium | implemented | engine/machinery-system.ts#applyMachineColdExposure; T | — |
| chisel-plow-12ft | CP12-015 | Low | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| chisel-plow-12ft | CP12-016 | Low | implemented | engine/calibration.ts:2; T | — |
| combine-class7 | CC7-001 | High | implemented | src/farmbench/engine/machinery-system.ts#applyCombineLoss; T | — |
| combine-class7 | CC7-002 | High | implemented | src/farmbench/engine/state/land-state.ts#grainTankBu | — |
| combine-class7 | CC7-003 | High | implemented | src/farmbench/tools/registry/machinery.ts#coldStartFailureRisk | — |
| combine-class7 | CC7-004 | Medium | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation; T | — |
| combine-class7 | CC7-005 | Medium | implemented | src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION | — |
| combine-class7 | CC7-006 | Medium | implemented | engine/machinery-system.ts#applyMachineColdExposure (withRecomputedResale; tankless via sprayerWaterFreezeRisk) | — |
| combine-class7 | CC7-007 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| combine-class7 | CC7-008 | Low | implemented | src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry.tool.inputSchema.properties | — |
| combine-class7 | CC7-009 | Low | implemented | src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict | — |
| combine-class7 | CC7-010 | Low | implemented | engine/observe.ts#buildObservation + engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE; T | — |
| combine-class7 | CC7-011 | Low | implemented | src/farmbench/engine/machinery-system.ts#wearFactor | — |
| combine-class9 | CC9-001 | High | implemented | tools/registry/machinery-logistics.ts#calibrateToolEntry + engine/crop-completion.ts#applyCropWorkOrderCompletion; T | — |
| combine-class9 | CC9-002 | High | implemented | src/farmbench/engine/state/land-state.ts#grainTankBu; T | — |
| combine-class9 | CC9-003 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| combine-class9 | CC9-004 | Medium | implemented | engine/machinery.ts#machineServiceOverdue + engine/machinery-system.ts#applyMachineOdometer; T | — |
| combine-class9 | CC9-005 | Medium | implemented | tools/registry/machinery-configure.ts#configureMachineToolEntry + engine/scheduler/index.ts#runScheduler (switchHoursPending); T | — |
| combine-class9 | CC9-006 | Low | implemented | engine/observe.ts#buildObservation + engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE; T | — |
| combine-class9 | CC9-007 | Low | implemented | src/farmbench/tools/registry-work-order-harvest.ts#cylinderConcaveMm; T | — |
| corn-header-8row | F-01 | High | implemented | engine/machinery.ts#withRecomputedResale + tools/registry/machinery.ts#machineryToolEntries (get_machinery_status); T | — |
| corn-header-8row | F-02 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| corn-header-8row | F-03 | High | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema; T | — |
| corn-header-8row | F-04 | High | implemented | src/farmbench/tools/registry-work-order-activation.ts#headerMount; T | — |
| corn-header-8row | F-05 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| corn-header-8row | F-06 | Medium | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| corn-header-8row | F-07a | Low | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| corn-header-8row | F-07b | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| corn-header-8row | F-08a | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (MACHINE_LAID_UP) + tools/registry/machinery-logistics.ts#layUpToolEntry (unlay_machine); T | — |
| corn-header-8row | F-08b | Medium | implemented | engine/machinery-system.ts#applyMachineColdExposure (withRecomputedResale; tankless via sprayerWaterFreezeRisk); T | — |
| corn-header-8row | F-09 | Medium | deferred | plan-prompt/equipment-08-corn-header-8row.md price figures; no hire_machine_days tool | Prompt/lat price figures remain unlabeled and no hire_machine_days tool exists. Next: doc-only — label 1155000 as used-market price and 49500 as monthly lease. |
| corn-header-8row | F-10 | Medium | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| corn-header-8row | F-11 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| corn-header-8row | F-12 | Medium | implemented | src/farmbench/engine/observe-alerts.ts#machine.condition; T | — |
| corn-header-8row | F-13 | Medium | partial | src/farmbench/engine/crop-completion.ts#applyHarvestCompletion:1995-2011 (no BIN_FULL gate) | Harvest lots stamp moisture/safe-moisture/holding clock (crop-completion.ts:2005-2011) but there is no BIN_FULL storage-capacity gate on the harvest lot path. Next: invasive. |
| field-cultivator-15ft | FC-01 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| field-cultivator-15ft | FC-02 | High | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema; T | — |
| field-cultivator-15ft | FC-03 | High | implemented | engine/machinery.ts#withRecomputedResale + tools/registry/machinery.ts#machineryToolEntries (get_machinery_status); T | — |
| field-cultivator-15ft | FC-04 | High | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| field-cultivator-15ft | FC-14 | High | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| field-cultivator-15ft | FC-05 | Medium | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| field-cultivator-15ft | FC-06 | Medium | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation; T | — |
| field-cultivator-15ft | FC-07 | Medium | implemented | engine/machinery-system.ts#applyMachineColdExposure; T | — |
| field-cultivator-15ft | FC-08 | Medium | implemented | engine/machinery.ts#machineServiceOverdue + engine/machinery-system.ts#applyMachineOdometer; T | — |
| field-cultivator-15ft | FC-09 | Medium | implemented | engine/observe.ts#buildObservation + engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE; T | — |
| field-cultivator-15ft | FC-10 | Medium | implemented | tools/registry/machinery-repair.ts#repairToolEntries; T | — |
| field-cultivator-15ft | FC-11 | Low | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema; T | — |
| field-cultivator-15ft | FC-12 | Low | implemented | tools/registry/machinery-configure.ts#configureMachineToolEntry + engine/scheduler/index.ts#runScheduler (switchHoursPending); T | — |
| field-cultivator-15ft | FC-13 | Low | implemented | engine/machinery-system.ts#createMachinerySystem + engine/machinery-system.ts#workingMachineId + engine/machinery.ts#applyMachineWear; T | — |
| forage-cutter | FC-01 | Critical | implemented | tools/registry/machinery-logistics.ts#calibrateToolEntry + engine/crop-completion.ts#applyCropWorkOrderCompletion | — |
| forage-cutter | FC-02 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| forage-cutter | FC-03 | High | implemented | src/farmbench/engine/forage.ts#baleForage (cut-quality factor) + #forageCutWindow; T | — |
| forage-cutter | FC-04 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (MACHINE_LAID_UP) + tools/registry/machinery-logistics.ts#layUpToolEntry (unlay_machine) | — |
| forage-cutter | FC-05 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| forage-cutter | FC-06 | High | implemented | engine/storage-logistics.ts#storageCapacityAvailable + engine/forage.ts#baleForage | — |
| forage-cutter | FC-07 | Medium | implemented | src/farmbench/tools/registry/machinery.ts#buy_machine (lead-time gate) | — |
| forage-cutter | FC-08 | Medium | implemented | src/farmbench/engine/machinery.ts#realisticResaleValueCents + tools/registry/machinery-auction.ts (LEASED_MACHINE) | — |
| forage-cutter | FC-09 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| forage-cutter | FC-10 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| forage-cutter | FC-11 | Medium | implemented | src/farmbench/engine/machinery-system.ts#applyMachineColdExposure (winterExposureEligible) | — |
| forage-cutter | FC-12 | Medium | implemented | engine/machinery.ts#machineServiceOverdue + engine/machinery-system.ts#applyMachineOdometer + tools/registry/machinery.ts#schedule_maintenance | — |
| forage-cutter | FC-13 | Low | implemented | src/farmbench/engine/machinery.ts#withRecomputedResale + #repairQuoteCents | — |
| forage-cutter | FC-14 | Low | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema | — |
| forage-cutter | FC-15 | Low | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| fuel-tank-and-water-system | FTW-02 | Critical | implemented | engine/machinery.ts#withRecomputedResale + tools/registry/machinery.ts#machineryToolEntries (get_machinery_status); T | — |
| fuel-tank-and-water-system | FTW-01 | High | implemented | src/farmbench/engine/machinery.ts#reserveL; T | — |
| fuel-tank-and-water-system | FTW-03 | High | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| fuel-tank-and-water-system | FTW-04 | High | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| fuel-tank-and-water-system | FTW-05 | High | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation; T | — |
| fuel-tank-and-water-system | FTW-06 | High | implemented | engine/machinery.ts#withRecomputedResale + tools/registry/machinery.ts#machineryToolEntries (get_machinery_status); T | — |
| fuel-tank-and-water-system | FTW-07 | High | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| fuel-tank-and-water-system | FTW-11 | High | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| fuel-tank-and-water-system | FTW-08 | Medium | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| fuel-tank-and-water-system | FTW-09 | Medium | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| fuel-tank-and-water-system | FTW-10 | Medium | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema; T | — |
| fuel-tank-and-water-system | FTW-12 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| fuel-tank-and-water-system | FTW-13 | Medium | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| fuel-tank-and-water-system | FTW-14 | Medium | implemented | engine/machinery.ts#withRecomputedResale + tools/registry/machinery.ts#machineryToolEntries (get_machinery_status); T | — |
| fuel-tank-and-water-system | FTW-15 | Low | partial | src/farmbench/tools/registry/structures.ts#build_structure:304 (partial) | A priced build_structure with duplicate-id guard exists (structures.ts#build_structure:304), but fuel burn is not quantized to whole litres and remaining diesel/water is not explicitly transferred or debited on utility structure sale. Next: invasive. |
| fuel-tank-and-water-system | FTW-16 | Low | deferred | src/farmbench/runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES:1516 (proxy lane) | V6 fuel-tier lane is still proxyLens (lifecycle-drivers-environmental.ts:1516) and the prompt symbol paths still name fuel-pricing.ts. Next: doc-only + runtime-proof-needed (dispatcher-driven careful/control refuel pair). |
| grain-bin-and-silo | GB-01 | High | implemented | src/farmbench/engine/market-system.ts#lot.storageStructureId; T | — |
| grain-bin-and-silo | GB-02 | High | implemented | src/farmbench/tools/registry/structures.ts#structures; T | — |
| grain-bin-and-silo | GB-03 | High | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| grain-bin-and-silo | GB-04 | High | implemented | src/farmbench/engine/market-system.ts#siloHeatingRisk; T | — |
| grain-bin-and-silo | GB-05 | High | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| grain-bin-and-silo | BS-08 | High | deferred | src/farmbench/runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES (no storage conditioning lane); T | No grain-bin conditioning persona lane in V6_PERSONA_LENSES (lifecycle-drivers-environmental.ts:1470-1570). Next: runtime-proof-needed — add a fixed-seed careful/control storage lane. |
| grain-bin-and-silo | GB-06 | Medium | implemented | src/farmbench/engine/machinery.ts#structureResaleValueAtCondition; T | — |
| grain-bin-and-silo | GB-07 | Medium | deferred | src/farmbench/tools/registry/infrastructure.ts#assertBinEntryInput:45-54 | assertBinEntryInput still only type-checks caller oxygenPct/crustedGrain/harnessUsed/standbyObserver (infrastructure.ts:45-54); no persisted harness/observer/oxygen derivation. Next: invasive/runtime-proof-needed. |
| grain-bin-and-silo | GB-08 | Medium | deferred | src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16 (no store_grain); T | WORK_ORDER_OPERATIONS has no store_grain/draw_grain entries (scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16) and store_grain/moveStorageLot are synchronous with no capacity-bounded queue. Next: invasive. |
| grain-bin-and-silo | GB-09 | Medium | deferred | src/farmbench/engine/scenario.ts#STRUCTURES:67 (grain_bin_hopper only); T | Opening state seeds grain_bin_hopper only (scenario.ts:85); no grain_bin/silo InfrastructureAssetState rows, so due days 160/210 are not observable. Next: catalog/scenario — seed both assets. |
| grain-bin-and-silo | GB-10 | Medium | implemented | tools/registry/machinery.ts#hire_contractor; T | — |
| grain-bin-and-silo | GB-11 | Low | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| grain-bin-and-silo | GB-12 | Low | implemented | src/farmbench/tools/input-schema-fallbacks.json#store_grain; T | — |
| grain-dryer | DRYER-001 | Critical | implemented | engine/state/types.ts#DryerAssetState + state.dryer:445-446,535 | — |
| grain-dryer | DRYER-002 | High | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| grain-dryer | DRYER-003 | High | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| grain-dryer | DRYER-004 | High | partial | src/farmbench/engine/automation-effects.ts#autoGrainDrying:365 (provisional AUTO_DRYER_* constants) | grain_dryer_controller delegates to autoGrainDrying (automation-effects.ts#autoGrainDrying:365), which still uses its own provisional AUTO_DRYER_* constants rather than drying.ts capacity/fuel authority. Next: invasive. |
| grain-dryer | DRYER-005 | High | implemented | engine/machinery-system.ts#createMachinerySystem + engine/machinery-system.ts#workingMachineId + engine/machinery.ts#applyMachineWear; T | — |
| grain-dryer | DRYER-006 | High | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| grain-dryer | DRYER-007 | Medium | deferred | src/farmbench/engine/market-system.ts Night pass (no grain grade-ageing writer) | No nightly grade-ageing writer for bushel grain lots in engine/market-system.ts. Next: invasive. |
| grain-dryer | DRYER-008 | Medium | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| grain-dryer | DRYER-009 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| grain-dryer | DRYER-010 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| grain-dryer | DRYER-011 | Medium | partial | src/farmbench/engine/crop-completion.ts#applyHarvestCompletion:2005-2011 | The harvest path stamps moisture/holding clock only for storage_sensitive and oilseed lots (crop-completion.ts:2005-2011), not for all wet grain lots. Next: invasive. |
| grain-dryer | DRYER-012 | Medium | deferred | src/farmbench/engine/state/types.ts#DryerAssetState (no sale/auction tool) | No dryer resale/auction tool and no disposal seam for the persisted DryerAssetState. Next: invasive. |
| grain-dryer | DRYER-013 | Low | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| grain-dryer | DRYER-014 | Low | deferred | dryer prompt symbol reference + missing dryer-specific schema key | Dryer prompt still carries a stale symbol reference and no dryer-specific schema entry. Next: doc-only. |
| grain-header-20ft | F-01 | High | implemented | engine/machinery.ts#withRecomputedResale + tools/registry/machinery.ts#machineryToolEntries (get_machinery_status); T | — |
| grain-header-20ft | F-02 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| grain-header-20ft | F-03 | High | implemented | src/farmbench/tools/input-schema-fallbacks.json#implementWidthM; T | — |
| grain-header-20ft | F-04 | High | implemented | src/farmbench/tools/registry-work-order-activation.ts#headerMount; T | — |
| grain-header-20ft | F-05 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| grain-header-20ft | F-06 | Medium | implemented | src/farmbench/tools/registry-work-order-harvest.ts#combineSettingsInBounds; T | — |
| grain-header-20ft | F-07a | Low | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts | — |
| grain-header-20ft | F-07b | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| grain-header-20ft | F-08a | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (MACHINE_LAID_UP) + tools/registry/machinery-logistics.ts#layUpToolEntry (unlay_machine); T | — |
| grain-header-20ft | F-08b | Medium | implemented | src/farmbench/engine/machinery.ts#fuelTankL | — |
| grain-header-20ft | F-09 | Medium | deferred | plan-prompt/equipment-09-grain-header-20ft.md price figures; no hire_machine_days tool | Prompt/lat price figures remain unlabeled and no hire_machine_days tool exists. Next: doc-only — label 1470000 as used/replacement price and 63000 as monthly lease. |
| grain-header-20ft | F-10 | Medium | implemented | src/farmbench/engine/observe-alerts.ts#effectData; T | — |
| grain-header-20ft | F-11 | Low | implemented | src/farmbench/engine/observe-alerts.ts#machine.condition; T | — |
| grain-truck-25t | GT-001 | High | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation; T | — |
| grain-truck-25t | GT-002 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| grain-truck-25t | GT-003 | Medium | implemented | engine/machinery.ts#machineServiceOverdue + engine/machinery-system.ts#applyMachineOdometer; T | — |
| grain-truck-25t | GT-004 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| grain-truck-25t | GT-005 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| grain-truck-25t | GT-006 | Medium | implemented | tools/registry/machinery.ts#hire_contractor; T | — |
| grain-truck-25t | GT-007 | Medium | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation; T | — |
| grain-truck-25t | GT-008 | Low | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema; T | — |
| grain-truck-25t | GT-009 | Low | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| grain-truck-25t | GT-010 | Low | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| grain-truck-25t | GT-011 | Low | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| greenhouse | GH-01 | Critical | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| greenhouse | GH-02 | High | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| greenhouse | GH-03 | High | implemented | src/farmbench/engine/beneficials.ts#beneficialId; T | — |
| greenhouse | GH-04 | Medium | implemented | src/farmbench/engine/observe-views.ts#climate.stickyCount; T | — |
| greenhouse | GH-05 | Medium | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| greenhouse | GH-06 | Medium | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| greenhouse | GH-07 | Medium | implemented | src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries; T | — |
| greenhouse | GH-08 | Medium | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| greenhouse | GH-09 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| greenhouse | GH-10 | Low | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| greenhouse | GH-11 | Low | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema; T | — |
| greenhouse | GH-12 | Low | partial | src/farmbench/engine/water-operations.ts#waterSystemStatus:180 (no greenhouse setpoints) | waterSystemStatus now exists (water-operations.ts#waterSystemStatus:180), but greenhouse irrigation/lighting setpoints remain absent and the design-doc symbol paths were not corrected. Next: doc-only + invasive. |
| greenhouse | GH-13 | Low | deferred | src/farmbench/engine/drying.ts#binEntryAllowed:905 (personnel-safety only) | binEntryAllowed remains a personnel-safety gate and the produce-storage distinction is documented only in the finding, not in the tool contract/design docs. Next: doc-only. |
| irrigation-pivot | IP-10 | Critical | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| irrigation-pivot | IP-01 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| irrigation-pivot | IP-02 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| irrigation-pivot | IP-03 | High | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| irrigation-pivot | IP-04 | Medium | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| irrigation-pivot | IP-05 | Medium | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| irrigation-pivot | IP-06 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| irrigation-pivot | IP-07 | Medium | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation; T | — |
| irrigation-pivot | IP-09 | Medium | deferred | src/farmbench/runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES (no profitable-pivot lane) | No auditable profitable-pivot persona lane; irrigation-winterisation-farmer is an advisory lens and no dispatcher-driven cash/NAV delta proof exists. Next: runtime-proof-needed. |
| irrigation-pivot | IP-08 | Low | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema; T | — |
| lime-capable-spreader | LCS-001 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| lime-capable-spreader | LCS-002 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| lime-capable-spreader | LCS-003 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| lime-capable-spreader | LCS-005 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| lime-capable-spreader | LCS-006 | Medium | implemented | engine/machinery.ts#withRecomputedResale + tools/registry/machinery.ts#machineryToolEntries (get_machinery_status); T | — |
| lime-capable-spreader | LCS-007 | Medium | implemented | engine/machinery-system.ts#applyMachineColdExposure (withRecomputedResale; tankless via sprayerWaterFreezeRisk) | — |
| lime-capable-spreader | LCS-008 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (MACHINE_LAID_UP) + tools/registry/machinery-logistics.ts#layUpToolEntry (unlay_machine) | — |
| lime-capable-spreader | LCS-009 | Medium | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE) | — |
| lime-capable-spreader | LCS-010 | Medium | implemented | engine/machinery.ts#machineServiceOverdue + engine/machinery-system.ts#applyMachineOdometer | — |
| lime-capable-spreader | LCS-011 | Medium | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation | — |
| lime-capable-spreader | LCS-012 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents | — |
| lime-capable-spreader | LCS-014 | Medium | implemented | tools/registry/machinery.ts#machineryToolEntries (get_machinery_status) (coldStartFailureRisk(winterDiesel === true)) | — |
| lime-capable-spreader | LCS-015 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| lime-capable-spreader | LCS-004 | Low | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| lime-capable-spreader | LCS-013 | Low | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| mechanical-weeder | MW-25-01 | Critical | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents | — |
| mechanical-weeder | MW-25-02 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents | — |
| mechanical-weeder | MW-25-03 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (MACHINE_LAID_UP) + tools/registry/machinery-logistics.ts#layUpToolEntry (unlay_machine); T | — |
| mechanical-weeder | MW-25-04 | High | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation; T | — |
| mechanical-weeder | MW-25-05 | Medium | implemented | tools/registry/machinery.ts#machineryToolEntries (get_machinery_status) (coldStartFailureRisk(winterDiesel === true)); T | — |
| mechanical-weeder | MW-25-06 | Low | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema | — |
| mechanical-weeder | MW-25-07 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| mechanical-weeder | MW-25-08 | Medium | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| mechanical-weeder | MW-25-09 | Medium | implemented | engine/observe-views.ts#projectFieldBlocks (weedStage/weedPressure/hoeInjuryRisk); T | — |
| mechanical-weeder | MW-25-10 | Medium | implemented | engine/machinery.ts#machineServiceOverdue + engine/machinery-system.ts#applyMachineOdometer | — |
| mechanical-weeder | MW-25-11 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| mechanical-weeder | MW-25-12 | Medium | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation | — |
| mechanical-weeder | MW-25-13 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| mechanical-weeder | MW-25-14 | Low | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| mechanical-weeder | MW-25-15 | Low | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| mechanical-weeder | MW-25-16 | Low | deferred | src/farmbench/runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES (no weeder lane) | No weeder counterfactual lane in V6_PERSONA_LENSES (lifecycle-drivers-environmental.ts:1470-1570). Next: runtime-proof-needed — add a fixed-seed weed-control lens. |
| mechanical-weeder | MW-25-17 | Low | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| milking-parlor | MP-01 | Critical | implemented | tools/registry/machinery-repair.ts#repairToolEntries; T | — |
| milking-parlor | MP-02 | Critical | implemented | engine/machinery-system.ts#applyMachineColdExposure; T | — |
| milking-parlor | MP-03 | High | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| milking-parlor | MP-04 | High | implemented | engine/machinery.ts#machineWorkRateFactor + engine/machinery.ts#machineGrounded; T | — |
| milking-parlor | MP-05 | High | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| milking-parlor | MP-06 | High | implemented | engine/machinery-system.ts#createMachinerySystem + engine/machinery-system.ts#workingMachineId + engine/machinery.ts#applyMachineWear; T | — |
| milking-parlor | MP-07 | Medium | implemented | src/farmbench/tools/input-schema-fallbacks.json#timesPerDay; T | — |
| milking-parlor | MP-08 | Medium | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema; T | — |
| milking-parlor | MP-09 | Medium | implemented | engine/machinery-system.ts#createMachinerySystem + engine/machinery-system.ts#workingMachineId + engine/machinery.ts#applyMachineWear; T | — |
| milking-parlor | MP-10 | Medium | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| milking-parlor | MP-11 | Low | implemented | src/farmbench/tools/registry/machinery.ts#configureToolEntries; T | — |
| milking-parlor | MP-12 | Medium | implemented | engine/observe.ts#buildObservation + engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE; T | — |
| mulcher | MUL-001 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| mulcher | MUL-002 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| mulcher | MUL-003 | High | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| mulcher | MUL-004 | High | implemented | engine/machinery.ts#machineMaintenanceCostCents + engine/machinery-system.ts#runScheduledMaintenance; T | — |
| mulcher | MUL-005 | High | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation; T | — |
| mulcher | MUL-006 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (MACHINE_LAID_UP) + tools/registry/machinery-logistics.ts#layUpToolEntry (unlay_machine); T | — |
| mulcher | MUL-007 | Medium | implemented | tools/registry/machinery-configure.ts#configureMachineToolEntry + engine/scheduler/index.ts#runScheduler (switchHoursPending); T | — |
| mulcher | MUL-008 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| mulcher | MUL-009 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| mulcher | MUL-010 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents | — |
| mulcher | MUL-011 | Low | implemented | engine/machinery.ts#machineServiceOverdue + engine/machinery-system.ts#applyMachineOdometer; T | — |
| mulcher | MUL-012 | Low | deferred | resale/repair/auction helper names unchanged in src/farmbench | Narrow resale/repair/auction helper names are unchanged; no clearly named combined wrappers were introduced. Next: doc-only (naming/scope clarification). |
| mulcher | MUL-013 | Low | deferred | src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine:76-90 (no mulcher kind) | No mulcher-specific calibration kind in calibrationKindsForMachine (machinery-logistics.ts:76-90); the machine still inherits generic tyre debt. Next: doc-only/catalog decision. |
| planter-16row | P16-01 | Critical | implemented | src/farmbench/engine/crop-completion.ts#applyPlantCompletion; T | — |
| planter-16row | P16-02 | Critical | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| planter-16row | P16-03 | High | implemented | src/farmbench/tools/registry/machinery-logistics.ts#VALIDATION_ERROR; T | — |
| planter-16row | P16-04 | High | implemented | src/farmbench/tools/registry/machinery.ts#leaseExpiryYearIndex; T | — |
| planter-16row | P16-05 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| planter-16row | P16-06 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| planter-16row | P16-07 | Medium | implemented | src/farmbench/engine/machinery-system.ts#laidUp | — |
| planter-16row | P16-08 | Medium | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| planter-16row | P16-09 | Medium | implemented | src/farmbench/engine/crop-completion.ts#configure.implementWeightKg; T | — |
| planter-16row | P16-10 | Medium | implemented | src/farmbench/engine/scheduler/machine-capability.ts#plant; T | — |
| planter-16row | P16-11 | Medium | implemented | src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE; T | — |
| planter-16row | P16-12 | Low | implemented | src/farmbench/tools/input-schema-fallbacks.json#options; T | — |
| planter-16row | P16-13 | Low | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| planter-8row | F-01 | Critical | implemented | src/farmbench/engine/scheduler/index.ts#applyCropWorkOrderCompletion; T | — |
| planter-8row | F-02 | High | implemented | src/farmbench/tools/registry-work-orders.ts#implementWidthM; T | — |
| planter-8row | F-03 | High | implemented | src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict; T | — |
| planter-8row | F-04 | High | implemented | src/farmbench/engine/scheduler/index.ts#order.configuredAttachmentId; T | — |
| planter-8row | F-05 | High | implemented | src/farmbench/tools/registry/machinery-logistics.ts#kind; T | — |
| planter-8row | F-06 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents | — |
| planter-8row | F-07 | Medium | implemented | src/farmbench/tools/registry/machinery.ts#get_machinery_status; T | — |
| planter-8row | F-08 | Medium | implemented | src/farmbench/tools/registry/machinery-repair.ts#INSUFFICIENT_SKILL | — |
| planter-8row | F-09 | Medium | implemented | src/farmbench/tools/registry/machinery-logistics.ts#MACHINE_LAID_UP; T | — |
| planter-8row | F-10 | Low | deferred | src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1137 (prompt names fuel-pricing.ts) | Prompt still cites engine/fuel-pricing.ts#dieselQuoteCentsPerL while the function lives at engine/machinery.ts#dieselQuoteCentsPerL:1137. Next: doc-only. |
| planter-8row | F-11 | Low | implemented | engine/calibration.ts:2 | — |
| potato-harvester-2row | PH2-001 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| potato-harvester-2row | PH2-002 | High | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation | — |
| potato-harvester-2row | PH2-003 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (MACHINE_LAID_UP) + tools/registry/machinery-logistics.ts#layUpToolEntry (unlay_machine) | — |
| potato-harvester-2row | PH2-004 | High | implemented | tools/registry/machinery.ts#machineryToolEntries (get_machinery_status) (coldStartFailureRisk(winterDiesel === true)); T | — |
| potato-harvester-2row | PH2-005 | High | implemented | engine/machinery-system.ts#createMachinerySystem + engine/machinery-system.ts#workingMachineId + engine/machinery.ts#applyMachineWear; T | — |
| potato-harvester-2row | PH2-006 | Medium | implemented | engine/storage-logistics.ts#storageCapacityAvailable + engine/forage.ts#baleForage | — |
| potato-harvester-2row | PH2-007 | Medium | implemented | tools/registry/machinery-logistics.ts#calibrateToolEntry + engine/crop-completion.ts#applyCropWorkOrderCompletion; T | — |
| potato-harvester-2row | PH2-008 | Medium | implemented | tools/registry/machinery-repair.ts#repairToolEntries | — |
| potato-harvester-2row | PH2-009 | Medium | implemented | tools/registry/machinery.ts#hire_contractor | — |
| potato-harvester-2row | PH2-010 | Medium | implemented | engine/observe.ts#buildObservation + engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE; T | — |
| potato-harvester-2row | PH2-011 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents | — |
| potato-harvester-2row | PH2-012 | Low | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation; T | — |
| potato-harvester-2row | PH2-013 | Low | implemented | tools/registry/machinery.ts#buy_machine + engine/machinery.ts#realisticResaleValueCents; T | — |
| potato-harvester-2row | PH2-014 | Low | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema; T | — |
| potato-planter-4row | PP4-01 | Critical | implemented | src/farmbench/engine/crop-completion.ts#populationFactor; T | — |
| potato-planter-4row | PP4-02 | High | implemented | src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict; T | — |
| potato-planter-4row | PP4-03 | High | implemented | src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder | — |
| potato-planter-4row | PP4-04 | Critical | implemented | src/farmbench/tools/input-schema-fallbacks.ts#V6_HANDLER_ARG_KEYS | — |
| potato-planter-4row | PP4-05 | High | implemented | src/farmbench/tools/registry/machinery.ts#leaseExpiryYearIndex | — |
| potato-planter-4row | PP4-06 | High | implemented | src/farmbench/engine/machinery.ts#dealerRepairQuoteCents | — |
| potato-planter-4row | PP4-07 | Medium | implemented | src/farmbench/tools/registry/machinery-logistics.ts#unlay | — |
| potato-planter-4row | PP4-08 | Medium | implemented | src/farmbench/tools/registry/observability.ts#context.catalog.crops.crops; T | — |
| potato-planter-4row | PP4-09 | Medium | implemented | src/farmbench/tools/registry/machinery.ts#equipmentId; T | — |
| potato-planter-4row | PP4-10 | Medium | implemented | src/farmbench/tools/registry-work-order-activation.ts#active; T | — |
| potato-planter-4row | PP4-11 | High | implemented | src/farmbench/tools/registry-work-order-planting.ts#forecastMinC; T | — |
| potato-planter-4row | PP4-12 | Medium | implemented | engine/machinery.ts#machineServiceOverdue + engine/machinery-system.ts#applyMachineOdometer | — |
| potato-planter-4row | PP4-13 | Medium | implemented | src/farmbench/engine/machinery-system.ts#frozen; T | — |
| potato-planter-4row | PP4-14 | Low | deferred | lat.md/ absent seed-populations.md; src/farmbench/catalog/seed-populations.ts exists | lat.md/seed-populations.md does not exist (lat.md/ contains catalog-domains.md and machinery-labor.md). Next: doc-only — repoint the reference to catalog-domains.md and catalog/seed-populations.ts. |
| potato-planter-4row | PP4-15 | Low | implemented | src/farmbench/tools/registry/machinery-repair.ts#INSUFFICIENT_SKILL | — |
| pull-type-sprayer-60ft | SPS-60-01 | Critical | implemented | engine/machinery.ts#machineWorkRateFactor + engine/machinery.ts#machineGrounded; T | — |
| pull-type-sprayer-60ft | SPS-60-02 | High | implemented | src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict; T | — |
| pull-type-sprayer-60ft | SPS-60-03 | High | implemented | src/farmbench/tools/registry-work-orders.ts#attachmentId; T | — |
| pull-type-sprayer-60ft | SPS-60-04 | High | implemented | tools/registry/machinery-logistics.ts#calibrateToolEntry + engine/crop-completion.ts#applyCropWorkOrderCompletion; T | — |
| pull-type-sprayer-60ft | SPS-60-05 | High | implemented | engine/machinery.ts#withRecomputedResale + tools/registry/machinery.ts#machineryToolEntries (get_machinery_status); T | — |
| pull-type-sprayer-60ft | SPS-60-06 | Medium | implemented | src/farmbench/tools/registry-work-orders.ts#QUEUED; T | — |
| pull-type-sprayer-60ft | SPS-60-07 | Medium | implemented | engine/machinery-system.ts#applyMachineColdExposure; T | — |
| pull-type-sprayer-60ft | SPS-60-08 | Medium | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE) | — |
| pull-type-sprayer-60ft | SPS-60-09 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| pull-type-sprayer-60ft | SPS-60-10 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (MACHINE_LAID_UP) + tools/registry/machinery-logistics.ts#layUpToolEntry (unlay_machine); T | — |
| pull-type-sprayer-60ft | SPS-60-11 | Low | implemented | src/farmbench/engine/observe-alerts.ts#SPRAYER_UNCALIBRATED | — |
| pull-type-sprayer-60ft | SPS-60-12 | Low | implemented | engine/calibration.ts:2 | — |
| pull-type-sprayer-60ft | SPS-60-13 | Low | deferred | src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1137 (prompt names fuel-pricing.ts); T | Prompt still cites engine/fuel-pricing.ts#dieselQuoteCentsPerL while the function lives at engine/machinery.ts#dieselQuoteCentsPerL:1137. Next: doc-only. |
| pull-type-sprayer-60ft | SPS-60-14 | Low | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| roller | R-01 | Critical | implemented | tools/registry/machinery-repair.ts#repairToolEntries; T | — |
| roller | R-02 | High | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| roller | R-03 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| roller | R-04 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| roller | R-05 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (MACHINE_LAID_UP) + tools/registry/machinery-logistics.ts#layUpToolEntry (unlay_machine); T | — |
| roller | R-06 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| roller | R-07 | Medium | implemented | tools/registry/machinery-repair.ts#repairToolEntries; T | — |
| roller | R-08 | Medium | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation; T | — |
| roller | R-09 | Medium | implemented | engine/machinery.ts#machineServiceOverdue + engine/machinery-system.ts#applyMachineOdometer; T | — |
| roller | R-10 | Low | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| roller | R-11 | Low | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| roller | R-12 | Medium | implemented | engine/observe.ts#buildObservation + engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE; T | — |
| roller | R-13 | Low | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| root-storage-cellar | RSC-01 | High | implemented | src/farmbench/tools/input-schema-fallbacks.ts#structureId; T | — |
| root-storage-cellar | RSC-02 | High | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| root-storage-cellar | RSC-03 | High | implemented | src/farmbench/engine/storage-logistics.ts#StructureState; T | — |
| root-storage-cellar | RSC-04 | High | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| root-storage-cellar | RSC-05 | High | implemented | src/farmbench/engine/market-system.ts#prepMultiplier; T | — |
| root-storage-cellar | RSC-06 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| root-storage-cellar | RSC-13 | High | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema | — |
| root-storage-cellar | RSC-07 | Medium | implemented | src/farmbench/engine/crop-quality.ts#ROOT_FROST_EXPOSURE; T | — |
| root-storage-cellar | RSC-08 | Medium | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| root-storage-cellar | RSC-09 | Medium | implemented | engine/machinery.ts#withRecomputedResale + tools/registry/machinery.ts#machineryToolEntries (get_machinery_status); T | — |
| root-storage-cellar | RSC-10 | Medium | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| root-storage-cellar | F24-01 | Medium | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| root-storage-cellar | RSC-12 | Low | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| row-crop-tractor-150 | RC150-001 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| row-crop-tractor-150 | RC150-002 | High | implemented | tools/registry/machinery.ts#machineryToolEntries (get_machinery_status) (coldStartFailureRisk(winterDiesel === true)); T | — |
| row-crop-tractor-150 | RC150-003 | High | implemented | src/farmbench/tools/registry/machinery-configure.ts#machine.equipmentId; T | — |
| row-crop-tractor-150 | RC150-004 | Medium | implemented | tools/registry/machinery-logistics.ts#calibrateToolEntry + engine/crop-completion.ts#applyCropWorkOrderCompletion; T | — |
| row-crop-tractor-150 | RC150-005 | Medium | implemented | src/farmbench/engine/machinery.ts#machineServiceOverdue; T | — |
| row-crop-tractor-150 | RC150-006 | Medium | implemented | engine/machinery-system.ts#applyMachineColdExposure (withRecomputedResale; tankless via sprayerWaterFreezeRisk); T | — |
| row-crop-tractor-150 | RC150-007 | Medium | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| row-crop-tractor-150 | RC150-008 | Medium | implemented | src/farmbench/engine/machinery-system.ts#workOrderFuelBurnL; T | — |
| row-crop-tractor-150 | RC150-009 | Medium | implemented | tools/registry/machinery.ts#buy_machine + engine/machinery.ts#realisticResaleValueCents; T | — |
| row-crop-tractor-150 | RC150-010 | Medium | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| row-crop-tractor-150 | RC150-011 | Medium | implemented | tools/registry/machinery-configure.ts#configureMachineToolEntry + engine/scheduler/index.ts#runScheduler (switchHoursPending); T | — |
| row-crop-tractor-150 | RC150-012 | Low | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema; T | — |
| row-crop-tractor-150 | RC150-013 | Low | implemented | engine/machinery-system.ts#applyMachineColdExposure (withRecomputedResale; tankless via sprayerWaterFreezeRisk); T | — |
| row-crop-tractor-150 | RC150-014 | Low | implemented | src/farmbench/engine/calibration.ts#calibrationAdjustmentCents; T | — |
| row-crop-tractor-300 | F01 | High | implemented | src/farmbench/tools/registry/machinery.ts#lease_machine; T | — |
| row-crop-tractor-300 | F02 | High | implemented | engine/machinery-system.ts#applyMachineColdExposure (withRecomputedResale; tankless via sprayerWaterFreezeRisk); T | — |
| row-crop-tractor-300 | F03 | Medium | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| row-crop-tractor-300 | F04 | Medium | implemented | src/farmbench/engine/scheduler/index.ts#runScheduler; T | — |
| row-crop-tractor-300 | F05 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| row-crop-tractor-300 | F06 | Medium | implemented | engine/machinery.ts#machineServiceOverdue + engine/machinery-system.ts#applyMachineOdometer; T | — |
| row-crop-tractor-300 | F07 | Medium | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| row-crop-tractor-300 | F12 | Medium | implemented | tools/registry/machinery-repair.ts#repairToolEntries | — |
| row-crop-tractor-300 | F08 | Low | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation; T | — |
| row-crop-tractor-300 | F09 | Low | implemented | engine/calibration.ts:2; T | — |
| row-crop-tractor-300 | F10 | Low | implemented | engine/machinery-system.ts#createMachinerySystem + engine/machinery-system.ts#workingMachineId + engine/machinery.ts#applyMachineWear | — |
| row-crop-tractor-300 | F11 | Low | deferred | src/farmbench/tools/registry/machinery.ts#buy_machine:900-901 (caller machineId honored) | buy_machine still honors a caller-supplied machineId (machinery.ts:900-901); nextMachineId is not the sole authority. Next: invasive — reject or validate against a persistent issued-ID set. |
| row-hoe | RH-001 | Critical | implemented | src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry; T | — |
| row-hoe | RH-002 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| row-hoe | RH-003 | High | implemented | src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder; T | — |
| row-hoe | RH-004 | High | implemented | src/farmbench/tools/registry/machinery.ts#machineMaintenanceCostCents; T | — |
| row-hoe | RH-005 | High | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation; T | — |
| row-hoe | RH-006 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (MACHINE_LAID_UP) + tools/registry/machinery-logistics.ts#layUpToolEntry (unlay_machine); T | — |
| row-hoe | RH-007 | High | implemented | tools/registry/machinery.ts#machineryToolEntries (get_machinery_status) (coldStartFailureRisk(winterDiesel === true)); T | — |
| row-hoe | RH-008 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| row-hoe | RH-009 | Medium | implemented | src/farmbench/tools/registry/machinery.ts#realisticResaleValueCents; T | — |
| row-hoe | RH-010 | Medium | implemented | src/farmbench/tools/registry/machinery.ts#leaseExpiryYearIndex; T | — |
| row-hoe | RH-011 | Medium | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| row-hoe | RH-012 | Medium | implemented | tools/registry/machinery-repair.ts#repairToolEntries; T | — |
| row-hoe | RH-013 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (MACHINE_LAID_UP) + tools/registry/machinery-logistics.ts#layUpToolEntry (unlay_machine); T | — |
| row-hoe | RH-016 | Medium | implemented | tools/registry/machinery-repair.ts#repairToolEntries; T | — |
| row-hoe | RH-014 | Low | implemented | src/farmbench/tools/input-schema-fallbacks.json#options; T | — |
| row-hoe | RH-015 | Low | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| row-hoe | RH-017 | Low | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema; T | — |
| row-hoe | RH-018 | Low | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| second-grain-truck | F-SGT-01 | Critical | implemented | src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder; T | — |
| second-grain-truck | F-SGT-02 | High | implemented | src/farmbench/engine/task-assignments.ts#haul; T | — |
| second-grain-truck | F-SGT-03 | High | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| second-grain-truck | F-SGT-04 | High | implemented | src/farmbench/engine/crop-haul.ts#haul; T | — |
| second-grain-truck | F-SGT-05 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| second-grain-truck | F-SGT-06 | Medium | implemented | src/farmbench/engine/observe-alerts.ts#get_machinery_status; T | — |
| second-grain-truck | F-SGT-07 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| second-grain-truck | F-SGT-08 | Low | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| self-propelled-sprayer | FB-SP-01 | Critical | implemented | tools/registry/machinery-logistics.ts#calibrateToolEntry + engine/crop-completion.ts#applyCropWorkOrderCompletion; T | — |
| self-propelled-sprayer | FB-SP-02 | High | implemented | src/farmbench/engine/scheduler/machine-capability.ts#attachmentId; T | — |
| self-propelled-sprayer | FB-SP-03 | High | implemented | src/farmbench/tools/registry/machinery.ts#spray_field; T | — |
| self-propelled-sprayer | FB-SP-04 | High | implemented | src/farmbench/tools/registry/machinery.ts#leaseExpiryYearIndex; T | — |
| self-propelled-sprayer | FB-SP-05 | Medium | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| self-propelled-sprayer | FB-SP-06 | Medium | implemented | engine/machinery.ts#machineServiceOverdue + engine/machinery-system.ts#applyMachineOdometer; T | — |
| self-propelled-sprayer | FB-SP-07 | Medium | implemented | tools/registry/machinery-repair.ts#repairToolEntries; T | — |
| self-propelled-sprayer | FB-SP-08 | Medium | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema; T | — |
| self-propelled-sprayer | FB-SP-09 | Medium | implemented | engine/machinery-system.ts#applyMachineColdExposure (withRecomputedResale; tankless via sprayerWaterFreezeRisk); T | — |
| self-propelled-sprayer | FB-SP-10 | Low | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (MACHINE_LAID_UP) + tools/registry/machinery-logistics.ts#layUpToolEntry (unlay_machine); T | — |
| self-propelled-sprayer | FB-SP-11 | Low | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema; T | — |
| skid-loader | SL-001 | Critical | implemented | src/farmbench/engine/infrastructure-assets.ts#construct; T | — |
| skid-loader | SL-002 | High | implemented | tools/registry/structures.ts#structuresToolEntries + engine/infrastructure-assets.ts; T | — |
| skid-loader | SL-003 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| skid-loader | SL-004 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| skid-loader | SL-005 | High | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| skid-loader | SL-006 | Medium | implemented | tools/registry/machinery-repair.ts#repairToolEntries; T | — |
| skid-loader | SL-007 | Medium | implemented | tools/registry/machinery.ts#buy_machine + engine/machinery.ts#realisticResaleValueCents; T | — |
| skid-loader | SL-008 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| skid-loader | SL-009 | Medium | implemented | engine/machinery-system.ts#applyMachineColdExposure; T | — |
| skid-loader | SL-010 | Medium | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation; T | — |
| skid-loader | SL-011 | Low | implemented | engine/machinery.ts#machineServiceOverdue + engine/machinery-system.ts#applyMachineOdometer; T | — |
| skid-loader | SL-012 | Low | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| stone-picker | SP-01 | High | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| stone-picker | SP-02 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| stone-picker | SP-03 | High | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| stone-picker | SP-04 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (MACHINE_LAID_UP) + tools/registry/machinery-logistics.ts#layUpToolEntry (unlay_machine); T | — |
| stone-picker | SP-05 | High | implemented | engine/machinery.ts#machineMaintenanceCostCents + engine/machinery-system.ts#runScheduledMaintenance; T | — |
| stone-picker | SP-06 | Medium | implemented | engine/machinery.ts#machineServiceOverdue + engine/machinery-system.ts#applyMachineOdometer; T | — |
| stone-picker | SP-07 | Medium | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/machinery-system.ts#fuelRateLPerHour; T | — |
| stone-picker | SP-08 | Medium | implemented | tools/registry/machinery.ts#machineryToolEntries (get_machinery_status) (coldStartFailureRisk(winterDiesel === true)); T | — |
| stone-picker | SP-09 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| stone-picker | SP-10 | Medium | implemented | engine/machinery-system.ts#createMachinerySystem + engine/machinery-system.ts#workingMachineId + engine/machinery.ts#applyMachineWear; T | — |
| stone-picker | SP-11 | Low | implemented | src/farmbench/tools/input-schema-fallbacks.json#buy_machine; T | — |
| stone-picker | SP-12 | Low | implemented | engine/machinery-system.ts#createMachinerySystem + engine/machinery-system.ts#workingMachineId + engine/machinery.ts#applyMachineWear; T | — |
| subsoiler | SUB-01 | High | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| subsoiler | SUB-02 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| subsoiler | SUB-03 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents; T | — |
| subsoiler | SUB-04 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| subsoiler | SUB-05 | High | implemented | tools/registry/machinery-logistics.ts#refuelToolEntry + engine/observe.ts#buildObservation; T | — |
| subsoiler | SUB-06 | High | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| subsoiler | SUB-07 | High | implemented | engine/machinery.ts#machineMaintenanceCostCents + engine/machinery-system.ts#runScheduledMaintenance; T | — |
| subsoiler | SUB-08 | Medium | implemented | tools/registry/machinery-repair.ts#repairToolEntries; T | — |
| subsoiler | SUB-09 | Medium | implemented | engine/machinery-system.ts#applyMachineColdExposure | — |
| subsoiler | SUB-10 | Medium | implemented | tools/registry/machinery-configure.ts#configureMachineToolEntry + engine/scheduler/index.ts#runScheduler (switchHoursPending) | — |
| subsoiler | SUB-11 | Medium | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + engine/machinery.ts#realisticResaleValueCents | — |
| subsoiler | SUB-12 | Low | deferred | src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1137 (prompt names fuel-pricing.ts); T | Prompt still cites engine/fuel-pricing.ts#dieselQuoteCentsPerL (actual: machinery.ts:1137) and the provisional 120¢/L claim is not reconciled in docs. Next: doc-only. |
| subsoiler | SUB-13 | Low | implemented | engine/machinery-system.ts#createMachinerySystem + engine/machinery-system.ts#workingMachineId + engine/machinery.ts#applyMachineWear; T | — |
| subsoiler | SUB-14 | Medium | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| tmr-mixer | TM-01 | Critical | implemented | src/farmbench/tools/registry/inputs.ts#construct; T | — |
| tmr-mixer | TM-02 | High | implemented | src/farmbench/tools/input-schema-fallbacks.json#mix_tmr; T | — |
| tmr-mixer | TM-03 | High | implemented | src/farmbench/tools/registry/inputs.ts#silage; T | — |
| tmr-mixer | TM-04 | High | implemented | tools/registry/machinery.ts#lease_machine + engine/machinery-system.ts#repossessExpiredLeases + tools/registry/machinery-auction.ts#settleMachineAuction (LEASED_MACHINE); T | — |
| tmr-mixer | TM-05 | High | implemented | tools/registry-work-orders.ts#createOperationWorkOrder + engine/physics.ts#planOperation; T | — |
| tmr-mixer | TM-06 | Medium | implemented | tools/registry/machinery-logistics.ts#calibrateToolEntry + engine/crop-completion.ts#applyCropWorkOrderCompletion; T | — |
| tmr-mixer | TM-07 | Medium | implemented | src/farmbench/tools/registry-work-orders.ts#construct; T | — |
| tmr-mixer | TM-08 | Medium | implemented | src/farmbench/engine/observe.ts#machine.fuelTankL; T | — |
| tmr-mixer | TM-09 | Low | implemented | src/farmbench/engine/scheduler/index.ts#availableSlotsFor; T | — |
| tmr-mixer | TM-10 | Medium | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + engine/observe-views.ts#buildObservation; T | — |
| utility-tractor-75 | UT75-001 | High | implemented | engine/scheduler/machine-capability.ts#machineCapabilityVerdict + tools/registry-work-order-activation.ts#resolveMachineBinding + engine/machinery.ts#checkMachineConfigure; T | — |
| utility-tractor-75 | UT75-002 | High | implemented | tools/registry/machinery.ts#machineryToolEntries (get_machinery_status) (coldStartFailureRisk(winterDiesel === true)); T | — |
| utility-tractor-75 | UT75-003 | High | implemented | src/farmbench/tools/registry/machinery-configure.ts#machine.equipmentId; T | — |
| utility-tractor-75 | UT75-004 | Medium | implemented | tools/registry/machinery-configure.ts#configureMachineToolEntry + engine/scheduler/index.ts#runScheduler (switchHoursPending); T | — |
| utility-tractor-75 | UT75-005 | Medium | implemented | src/farmbench/engine/machinery.ts#machineServiceOverdue; T | — |
| utility-tractor-75 | UT75-006 | Medium | implemented | tools/registry/machinery-logistics.ts#calibrateToolEntry + engine/crop-completion.ts#applyCropWorkOrderCompletion; T | — |
| utility-tractor-75 | UT75-007 | Medium | implemented | engine/machinery-system.ts#applyMachineColdExposure (withRecomputedResale; tankless via sprayerWaterFreezeRisk); T | — |
| utility-tractor-75 | UT75-008 | Medium | implemented | engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE + src/farmbench/engine/observe-views.ts#buildObservation; T | — |
| utility-tractor-75 | UT75-009 | Medium | implemented | tools/registry/machinery.ts#hire_contractor | — |
| utility-tractor-75 | UT75-010 | Medium | implemented | tools/registry/machinery.ts#buy_machine + engine/machinery.ts#realisticResaleValueCents; T | — |
| utility-tractor-75 | UT75-011 | Low | implemented | tools/input-schema-fallbacks.json + tools/registry.ts#toolArgSchema; T | — |
| utility-tractor-75 | UT75-012 | Low | implemented | engine/machinery-system.ts#applyMachineColdExposure (withRecomputedResale; tankless via sprayerWaterFreezeRisk); T | — |
| utility-tractor-75 | UT75-013 | Low | implemented | src/farmbench/engine/calibration.ts#partsLeadDays; T | — |

## Totals

Total findings: 501. **implemented 469 · partial 8 · deferred 24**.

Implemented share: 93.6%. Partial share: 1.6%. Deferred share: 4.8%.
