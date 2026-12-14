# Digest C04 - machinery-consequences
Scope: 14 audits (consequences/equipment). Severity totals: C0 H14 M43 L40 I0.
Audits digested: 01-tractors-and-drawbar-implements, 02-planters-and-seeding, 03-sprayers-and-application, 04-combines-and-headers, 05-grain-trucks-and-hauling, 06-grain-storage-and-drying, 07-forage-harvest-and-storage, 08-root-and-specialty-harvest, 09-loaders-and-attachments, 10-livestock-feed-and-milking-equipment, 11-irrigation-and-water-equipment, 12-farm-structures-fuel-and-energy, 13-weeding-and-stone-removal, 14-infrastructure-and-automation

## Clusters
### K1. Night scheduled service is a flat-fee full-condition heal (H1 M4; 5 findings across 5 audits)
- Root cause: `runScheduledMaintenance` passes `100 - condition` into `repairMachine(..., 0)` and clears `outOfService`/`readyTick`, so wear, mud damage and breakdown downtime vanish for `2% of value + 12,000c`; it runs automatically at Night on 100 engine hours or 500 km.
- Modules/files: machinery-system.ts#createMachinerySystem, machinery.ts#machineMaintenanceCostCents, tools/registry/machinery.ts#machineryToolEntries.
- Representative findings: `consequences/equipment/01-tractors-and-drawbar-implements#F1` - Routine maintenance is a flat-fee full overhaul that bypasses repair downtime; `consequences/equipment/02-planters-and-seeding#P2-06` - Planter service is a flat-fee full-condition heal; `consequences/equipment/04-combines-and-headers#P4-06` - Combine/header service is a flat-fee full-condition heal; `consequences/equipment/05-grain-trucks-and-hauling#P5-06` - Truck service is a flat-fee full-condition heal
- Fix sketch: Restore a bounded service floor (`min(100, condition + 15)`) priced through `repairQuoteCents(fullConditionValueCents(machine), gain, false)`; reset clocks but never clear an active repair's downtime.
- Acceptance: overdue machine at condition 40 services once, posts only the bounded quote and resets clocks; a broken machine with an active repair is not healed by service.
- Priority: P0 - shared by every machinery family and undercuts the entire repair economy.

### K2. Outlet/settlement paths ignore the quality and residue refusal gates (H3 M1; 4 findings across 4 audits)
- Root cause: Gates exist (`seedLotExitGate`, `sprayResidueRefusal`, `potatoOutletGradeDecision`, drought outlet resolution) but no sale/donation/feed/insurance/salvage/collateral path imports them; settlement applies only price or discount, so contaminated or condemned lots trade normally.
- Modules/files: crop-completion.ts#seedLotExitGate, sprayer-hygiene.ts#sprayResidueRefusal, market-sale-paths.ts, water-rights.ts#droughtOutletLotBlock, crop-quality.ts#potatoOutletGradeDecision.
- Representative findings: `consequences/equipment/02-planters-and-seeding#P2-01` - Seed-lot contamination has no producer and its exit gate has no outlet; `consequences/equipment/03-sprayers-and-application#P3-01` - The uniform spray-residue refusal is consumed by no outlet; `consequences/equipment/08-root-and-specialty-harvest#F4` - Potato outlet grade refusal matrix is advisory only; `consequences/equipment/11-irrigation-and-water-equipment#F1` - Drought outlet decisions never reach settlement
- Fix sketch: Call each gate in every lot outlet and in `settledLotPriceCents`; return the registered refusal code with an enabling tool, apply the published discount, and stamp producing state (seed contamination, drought grade ceiling).
- Acceptance: a residue-0.15 lot is refused at sale until a paid cleanout; a drought-severity-1 lot is refused or zero-payable; a sample potato is refused at the processor; a clean lot sells at the unchanged quote.
- Priority: P0 - three Highs; contamination currently has no economic consequence at sale.

### K3. Spill seams are unreachable: consumers are live but no writer exists (H3 M1 L1; 5 findings across 5 audits)
- Root cause: `recordMachineSpill`/`recordBoomSpill`/`recordHaulSpill` and their contain/clean helpers have no callers; no public trigger or paid containment action is exposed, while `settleMachineSpills` and alert branches consume records that can never be created (the public `record_spill` tools operate on `extendedSystems.waste.spills` instead).
- Modules/files: machinery.ts#recordMachineSpill, machinery-system.ts#createMachinerySystem, sprayer-hygiene.ts#recordBoomSpill, crop-haul.ts#recordHaulSpill, tools/registry/operations.ts.
- Representative findings: `consequences/equipment/01-tractors-and-drawbar-implements#F3` - Machine spill seam is unreachable: no writer creates `MachineState.spill`; `consequences/equipment/03-sprayers-and-application#P3-02` - Boom-spill seam is unreachable; `consequences/equipment/05-grain-trucks-and-hauling#P5-01` - Haul-spill seam has no writer; `consequences/equipment/07-forage-harvest-and-storage#P7-05` - Machine spill seam is unreachable
- Fix sketch: Wire real triggers (breakdown hydraulic/fuel release, boom strike, haul loss) to the record functions, expose containment/cleanup as paid actions, and gate settlement on containment with a once-key.
- Acceptance: a forced spill records exactly one entry, alerts, posts cleanup once and stores `cleaned: true`; a replayed Night mints no second record or debit.
- Priority: P1 - three Highs, though consequence is confined to incident accounting.

### K4. Implement fouling and cleaning are dead: `clean_implement` is unregistered (H2 L2; 4 findings across 4 audits)
- Root cause: `cleanImplementToolEntry` is never imported into `machineryToolEntries`; `implementFoulingPct`, `implementCleaningGate`, `foulingFuelUpliftPct` and `foulingWearUpliftPct` have no callers, and `CLEANABLE_KINDS` excludes loader attachments.
- Modules/files: tools/registry/machinery-logistics.ts#cleanImplementToolEntry, #implementCleaningGate, #CLEANABLE_KINDS, tools/registry/machinery.ts#machineryToolEntries, machinery-system.ts#createMachinerySystem.
- Representative findings: `consequences/equipment/01-tractors-and-drawbar-implements#F2` - `clean_implement` is unregistered and its fouling consequence has no caller; `consequences/equipment/02-planters-and-seeding#P2-02` - `clean_implement` is unregistered and planter fouling has no caller; `consequences/equipment/07-forage-harvest-and-storage#P7-07` - Implement cleaning is unregistered; `consequences/equipment/09-loaders-and-attachments#F6` - Loader attachments cannot be cleaned
- Fix sketch: Register the tool, call `implementCleaningGate` at till/plant/bale settlement, fold fouling into `regimeFuelUplift`/`wearFactor`, add loader to `CLEANABLE_KINDS`, and guard with a once-key or same-day check.
- Acceptance: >=0.5 fouling refuses work until a 2,500c cleanout; a second cleanout the same day posts nothing; fouling cannot fall without a paid action.
- Priority: P1 - two Highs; both the advertised refusal and the paid cleanout are absent.

### K5. Calibration is resolved against the wrong machine or not consumed at all (H1 M4 L1; 6 findings across 5 audits)
- Root cause: Baler settlement reads `order.machineId` (the tractor) instead of the attachment; `applyCalibrationConsequences` skips the spray notice while `regimeFuelUplift` still charges; combine, mulcher, weeder and stone-picker calibration branches/routines are missing.
- Modules/files: forage.ts#applyForageWorkOrderCompletion, calibration.ts#balerCalibrationLossPct, machinery-system.ts#createMachinerySystem, crop-completion-harvest.ts#applyHarvestCompletion, machinery-logistics.ts#calibrationKindsForMachine.
- Representative findings: `consequences/equipment/07-forage-harvest-and-storage#P7-01` - Baler settlement reads the power unit, not the baler; `consequences/equipment/01-tractors-and-drawbar-implements#F12` - Calibration notices still skipped for non-exempt operations with no stamp; `consequences/equipment/04-combines-and-headers#P4-07` - Overdue combine calibration is priced but never announced; `consequences/equipment/13-weeding-and-stone-removal#F3` - None of the three implements has a calibration routine
- Fix sketch: Resolve the working implement for bale quality/overdue, move spray/tyre branches before the guard, and add the missing combine/mulcher/weeder/stone-picker branches or document the refusal as intended.
- Acceptance: a calibrated baler behind a worn tractor takes no 6% loss; an uncalibrated spray emits `SPRAYER_UNCALIBRATED` with priced waste; every priced calibration loss has a matching notice.
- Priority: P1 - High baler mispricing plus a broad notice/price disagreement.

### K6. Combine harvest chain seams and opening-fleet stamps are inert (H1 M3 L1; 5 findings across 2 audits)
- Root cause: `buildStartingState` stamps only fuel capacity (no grain tank), harvest mints the full lot while the tank counter is capped, the rock trap has no writer, grain-path cleanout has no writer/caller, and the opening fleet has no forage implement.
- Modules/files: scenario.ts#buildStartingState, crop-completion-harvest.ts#applyHarvestCompletion, machinery-logistics.ts#unloadGrainToolEntry, harvest.ts#recordGrainPathCleanout, equipment.json#starting_fleet.
- Representative findings: `consequences/equipment/04-combines-and-headers#P4-01` - The opening combine has no grain-tank seam; `consequences/equipment/04-combines-and-headers#P4-02` - Tank counter is capped while the full lot is minted; `consequences/equipment/04-combines-and-headers#P4-03` - Rock trap cannot be engaged; `consequences/equipment/04-combines-and-headers#P4-04` - Grain-path cleanout gate has no writer or harvest caller
- Fix sketch: Stamp `grainTankCapacityBu` from the catalog at scenario build, align mint/unload (or convert units), add a rock-trap configure/status seam and a cleanout action feeding `harvestToInventory`, and either add a forage implement or state the acquisition-first premise.
- Acceptance: the opening combine blocks at 350 bu and unloads into a bin; all minted bushels can be unloaded; an engaged rock trap prevents the ingestion repair; a programme lot without cleanout settles conventional.
- Priority: P1 - one High and four inert harvest-chain seams.

### K7. Protected-cultivation benefit ignores the structure's condition and lifecycle (H1 M1; 2 findings across 1 audit)
- Root cause: `protectedYieldFactor`/`frostBufferC` read only `field.protectedStructure.kind`, so a storm-damaged greenhouse keeps its full multiplier and frost buffer; the 20-structure cap exists only as an invariant throw, not a coded refusal.
- Modules/files: protected-cultivation.ts#protectedYieldFactor, #frostBufferC, #buildProtectedStructure, state/invariants-extra.ts.
- Representative findings: `consequences/equipment/12-farm-structures-fuel-and-energy#F1` - Protected-cultivation benefit ignores its structure's condition; `consequences/equipment/12-farm-structures-fuel-and-energy#F3` - Protected-structure cap is enforced only by an invariant
- Fix sketch: Persist the installed structure id on the field seam, scale multiplier/buffer by `condition/100` (zero below failure), and check the cap before posting with a registered `LIMIT_REACHED`.
- Acceptance: a condition-100 greenhouse keeps 1.35x and its buffer; a failed one grants neither and names `repair_structure`; the 21st build is refused with no cash spent and valid state.
- Priority: P1 - High; the benefit out-earns the written-down asset.

### K8. Predation risk is disconnected from enclosure state and silently capped (H1 M1 L1; 3 findings across 1 audit)
- Root cause: `predationRisk` never reads failed fence/gate infrastructure or `perimeter_fence`; `MAX_PREDATION_EVENTS` makes the Night pass `continue` forever after 24 lifetime events; Night prices pre-decay hygiene because risk is computed from the original state.
- Modules/files: predation.ts#predationRisk, #advancePredationNight, farm-security.ts, scenario.ts (perimeter_fence).
- Representative findings: `consequences/equipment/14-infrastructure-and-automation#F1` - Predation risk does not consume fence/gate failure; `consequences/equipment/14-infrastructure-and-automation#F2` - Predation silently stops forever at the event cap; `consequences/equipment/14-infrastructure-and-automation#F3` - Night predation prices the pre-decay hygiene state
- Fix sketch: Derive enclosure service from fence/gate assets and multiply exposure before the 0.2 cap; keep a bounded event history without bounding the mechanic; compute risk from the updated herd/state.
- Acceptance: a failed fence raises nightly risk; a herd with 24 old events can still suffer a kill while history stays at 24; a fresh hygiene drop is priced the same night.
- Priority: P1 - High plus two correctness gaps in one subsystem.

### K9. Storage dust/fire cleanup is unreachable, so a refused bin can never be made safe (H1 M1; 2 findings across 2 audits)
- Root cause: `cleanStorageStructure` is the only writer of the dust-sweep stamps but no tool exposes it; wet grain raises dust to the permanent 60 refusal threshold while the explosion roll keeps running and the notice names an unavailable recovery.
- Modules/files: infrastructure-assets.ts#cleanStorageStructure, #storageDustStatus, #applyStorageExplosion, tools/registry storage entries.
- Representative findings: `consequences/equipment/06-grain-storage-and-drying#P6-01` - Dust-sweep cleanup is unreachable, so a refused bin can never be made safe; `consequences/equipment/07-forage-harvest-and-storage#P7-04` - Combustion-risk structure cleanup is unreachable
- Fix sketch: Add `manage_storage {action:'clean_bin'}` (or an infrastructure action) that calls `cleanStorageStructure`, charges 7,500c once per structure/day, and stamps the sweep.
- Acceptance: a dust-refused bin is cleaned for 7,500c, the refusal clears and the explosion roll drops; a same-day second clean charges nothing.
- Priority: P1 - High; a safety refusal with no legal resolution.

### K10. Caller-declared physical state overrides persisted truth and paid actions (M3; 3 findings across 3 audits)
- Root cause: Tools accept caller labels for physical state: `clampCondition:'protected'` grants frost immunity for free, `inspect_pivot` writes any uniformity for free, and an unclean spray override rewrites the residue record.
- Modules/files: tools/registry/storage.ts#store_root_crop, crop-quality.ts#applyRootFrostExposure, tools/registry/field-work.ts#inspect_pivot, water-rights.ts#resolveIrrigationAuthority, crop-operations.ts#applySprayWorkOrder.
- Representative findings: `consequences/equipment/08-root-and-specialty-harvest#F1` - Free caller-declared clamp protection bypasses paid protection and frost exposure; `consequences/equipment/11-irrigation-and-water-equipment#F2` - Free caller pivot-uniformity writes remain; `consequences/equipment/03-sprayers-and-application#P3-04` - `uncleanOverride` rewrites residue truth and is usually consequence-free
- Fix sketch: Derive physical state from persisted sensors/structure condition, refuse or ignore caller labels, route protected/cleaned requests through the paid seams, and preserve prior residue history on override.
- Acceptance: a caller `protected` label with a warm/wet cellar is refused or ignored and frost loss applies; raising uniformity requires the paid pivot service; an override leaves the prior mode in history and keeps the changeover gate.
- Priority: P2 - Medium, but it reopens paid actions for free.

### K11. Loader/construct hazards and suitability are computed but never settled (M2 L2; 4 findings across 1 audit)
- Root cause: `loaderHazardFires` has no caller, `applyMachineWear` never receives `loadT`/`ratedLoadT`, construct work orders carry no `subTask`, no seeded construct-defect outcome exists, and the infrastructure construct gain needs a second tool call.
- Modules/files: application-constraints.ts#loaderOverloadWearUpliftPct, #loaderTipHazardPct, #loaderHazardFires, machinery.ts#applyMachineWear, scheduler/work-orders.ts, machine-capability.ts, infrastructure-assets.ts#applyInfrastructureConstruction.
- Representative findings: `consequences/equipment/09-loaders-and-attachments#F1` - Loader overload wear, misuse hours and tip/rollover hazard are computed but never settled; `consequences/equipment/09-loaders-and-attachments#F2` - Construct work orders carry no sub-task; `consequences/equipment/09-loaders-and-attachments#F5` - No seeded construct-defect outcome; `consequences/equipment/09-loaders-and-attachments#F7` - Infrastructure construct gain requires a second tool call
- Fix sketch: Derive booked load from the attachment's rated capacity, stamp `subTask` on construct effects and enforce it at activation/dispatch, settle wear/injury/liability once, roll a seeded defect, and apply the infrastructure gain at completion.
- Acceptance: an overloaded construct raises wear by the uplift exactly once and can produce one injury/liability posting; forks for `dig` are refused; a misuse construct can stamp a defect; completing an infrastructure order raises condition once.
- Priority: P2 - Medium; reckless constructs are currently free, though the surface is narrow.

### K12. Zoned commits and the weed-seed model bypass the whole-field consequences (M2 L1; 3 findings across 1 audit)
- Root cause: `applyProportionalFieldEffect` multiplies by `zoneFactor` only: zoned weed commits skip `weedToolDecision`, timing injury and resistance stamp; stone picks skip young-stand trample; mulch skips compaction; species-level seed-return helpers have no caller; a standless field is priced as corn.
- Modules/files: scheduler/zone-commit.ts#applyProportionalFieldEffect, scheduler/index.ts, crop-operations.ts#mechanicalSeedbankAfter, application-constraints.ts#weedSeedReturnShare.
- Representative findings: `consequences/equipment/13-weeding-and-stone-removal#F1` - Species-level weed seed return is helper-only; `consequences/equipment/13-weeding-and-stone-removal#F2` - Zoned weed/stone/mulch commits bypass tool decisions, injury, resistance, trample and compaction; `consequences/equipment/13-weeding-and-stone-removal#F4` - Weed tool decision assumes corn on a fallow field
- Fix sketch: Compute the order-level decision/timing/resistance once and apply per zone (`factor^fraction`, injury/trample x fraction, stamp on the final zone); wire the species model or document the scalar; refuse or neutralize standless passes.
- Acceptance: a zoned hoe pass on broadcast corn books the same injury and resistance as whole-field; a blocking-species escape banks more than a cosmetic one; a fallow pass is refused or neutral.
- Priority: P2 - Medium; only zoned (`realism_v1`) fields are affected.

### K13. Stored-crop and cooler regime fields are persisted but not enforced (M2 L2; 4 findings across 1 audit)
- Root cause: `clampHoldDays` is stored/validated/displayed but never read by quality or frost advancement; flower harvest stamps cooler setpoints without reserving capacity or linking the lot; the holding alert fires only after the window is exceeded; `curingDays` is persisted with no cure stage.
- Modules/files: storage.ts#store_root_crop, crop-quality.ts#advanceStoredCropQuality, #rootHoldingWindowStatus, crop-completion.ts#applyFlowerHarvestCompletion, infrastructure-assets.ts#flowerCoolerLoadBunches.
- Representative findings: `consequences/equipment/08-root-and-specialty-harvest#F2` - `clampHoldDays` is persisted, validated and displayed but never consumed; `consequences/equipment/08-root-and-specialty-harvest#F3` - Flower harvest stamps cooler conditions without reserving cooler capacity or linking the lot; `consequences/equipment/08-root-and-specialty-harvest#F8` - Root holding alert fires only after the window is exceeded; `consequences/equipment/08-root-and-specialty-harvest#F9` - Curing days are persisted but no cure stage is enforced
- Fix sketch: Apply a clamp-window loss multiplier/alert, gate flower harvest on `flowerCoolerCapacityGate` and stamp `storageStructureId` (queue `COOLER_FULL` otherwise), add an anticipatory holding alert at ~80%, and stamp/enforce a cure window.
- Acceptance: day 11 of a 10-day clamp raises loss/alert; a full cooler queues the lot without cooler stamps; a pre-cure cold-storage or sale takes a bounded penalty.
- Priority: P2 - Medium; advertised storage mechanics are dead fields.

### K14. Automatic Night charges do not share one affordability decision (M3; 3 findings across 3 audits)
- Root cause: Emergency feed posts inventory/cash with no `cashCents` guard; the Night burst repair subtracts unconditionally while the interactive repair checks cash; protected-structure energy silently returns when cash is short instead of posting a payable or throttling the benefit.
- Modules/files: forage.ts#applyForageBudgetClosure, agronomy.ts#settleAgronomyCharges, protected-cultivation.ts#advanceProtectedNight.
- Representative findings: `consequences/equipment/07-forage-harvest-and-storage#P7-03` - Emergency-feed purchase posts without a cash check; `consequences/equipment/11-irrigation-and-water-equipment#F3` - Night burst repair posts without a funds guard; `consequences/equipment/12-farm-structures-fuel-and-energy#F2` - Protected-structure energy is silently skipped when cash is short
- Fix sketch: Use one affordability helper: clamp to cash, post an uncovered obligation for the remainder, or throttle the protected benefit, and emit a shortfall notice with an enabling tool.
- Acceptance: cash never goes negative from an automatic charge; an insolvent farm records a payable or loses the benefit, never free energy.
- Priority: P2 - Medium; invariant and accounting risk.

### K15. Refusals and notices name recovery paths that do not exist (M5; 5 findings across 5 audits)
- Root cause: Advertised enabling tools are unregistered or cannot satisfy the refusal: `TENDER_CLEANOUT_REQUIRED` names `configure_machine`, trailer cleanout names `clean_trailer_bed`, dryer repair instructions do not reach the dryer, wet bales have no drying action, and `SENSOR_DRIFT_DUE` names `recalibrate_sensor`.
- Modules/files: registry-work-order-planting.ts#createPlantingWorkOrder, crop-haul.ts#trailerCarryoverBlocked, infrastructure-assets.ts#serviceDryer, forage.ts#forageLotSaleBlockReason, sensor-irrigation.ts#SENSOR_RECALIBRATION_ENABLING_TOOL.
- Representative findings: `consequences/equipment/02-planters-and-seeding#P2-05` - `TENDER_CLEANOUT_REQUIRED` names the wrong enabling tool; `consequences/equipment/05-grain-trucks-and-hauling#P5-02` - Trailer-bed carryover guard is unreachable and names a nonexistent tool; `consequences/equipment/06-grain-storage-and-drying#P6-02` - Dryer service and derate have no caller; `consequences/equipment/14-infrastructure-and-automation#F4` - Sensor-drift recovery names an unregistered tool
- Fix sketch: Register or rename each named action, expose the paid recovery (clean trailer bed, service dryer, dry bales, recalibrate sensor), and test that every refusal's `enablingTool` resolves to a registered handler.
- Acceptance: each refusal can be cleared by the named tool; a wrong tool does not clear it; replay does not double-charge.
- Priority: P2 - Medium; agents are told to use tools that do not exist.

### K16. Cancellation/refusal does not reverse consumed inputs or fees (M2; 2 findings across 2 audits)
- Root cause: Seed is consumed and expensed at plant dispatch but `cancel_work_order` only releases bindings; haul freight is posted at booking and is not tied to a reversible memo, so refusal or cancellation keeps the charge.
- Modules/files: tools/registry/scheduler.ts#cancel_work_order, scheduler/index.ts#reverseWorkOrderCosts, input-market.ts#consumeSeedInventoryForPlantOrder, tools/registry/logistics.ts#logisticsToolEntries, crop-haul.ts#applyHaulWorkOrder.
- Representative findings: `consequences/equipment/02-planters-and-seeding#P2-03` - Cancelling an active plant order loses dispatch-consumed seed without reversal; `consequences/equipment/05-grain-trucks-and-hauling#P5-03` - Freight is charged at booking and not reversed on refusal or cancellation
- Fix sketch: On cancel/refusal reverse the exact posting and restore consumed lots (or defer consumption to completion), and bind freight to the order id or post it at receipt.
- Acceptance: cancelling after dispatch restores seed and reverses the entry exactly once; a refused/cancelled haul reverses freight once; a completed haul keeps one posting.
- Priority: P2 - Medium; direct cash/inventory loss.

### K17. Haul weight gate uses one bushel weight and fails open without a catalog (M1 L1; 2 findings across 1 audit)
- Root cause: The GVW/payload gate converts bushels at 56 lb regardless of crop test weight, understating wheat/soy loads, and `haulLoadGate` silently passes when no equipment catalog is supplied.
- Modules/files: crop-haul.ts#haulLoadGate, elevator.ts#truckLoadsForBushels.
- Representative findings: `consequences/equipment/05-grain-trucks-and-hauling#P5-04` - Payload/GVW gate uses one 56 lb/bu weight for every crop; `consequences/equipment/05-grain-trucks-and-hauling#P5-05` - `haulLoadGate` fails open without an equipment catalog
- Fix sketch: Pass the lot/crop test weight into the gate and load-count math; fail closed with `NO_CAPABLE_EQUIPMENT` when the catalog is absent (or require it).
- Acceptance: a 60 lb/bu load is capped below 892 bu; an overloaded load without a catalog is refused; corn keeps today's limit.
- Priority: P2 - Medium; overloading is under-priced.

### K18. Sprayer hygiene is opt-in and not persisted product truth (M3 L1; 4 findings across 1 audit)
- Root cause: An unregistered sprayer records no residue, applied-product expiry is a lot-id substring, the self-propelled sprayer's boom/tank freeze risk is skipped when it has a fuel tank, and cleanout prices only the fee (labour/water constants unused).
- Modules/files: sprayer-hygiene.ts#recordSprayResidue, #storageEfficacyFactor, #cleanSprayer, registry-work-orders.ts#createSprayWorkOrder, machinery-system.ts#createMachinerySystem (cold exposure).
- Representative findings: `consequences/equipment/03-sprayers-and-application#P3-05` - Hygiene is opt-in; an unregistered sprayer has no residue truth; `consequences/equipment/03-sprayers-and-application#P3-06` - Applied product expiry is a lot-id substring; `consequences/equipment/03-sprayers-and-application#P3-08` - Boom/tank water-freeze risk is skipped when the sprayer has a fuel tank; `consequences/equipment/03-sprayers-and-application#P3-09` - Cleanout prices only the fee
- Fix sketch: Auto-register or refuse an unregistered spray, stamp/read expiry on product lots, combine fuel cold-start with sprayer water-freeze risk for sprayer kinds, and debit the published labour/water.
- Acceptance: A then B on a fresh sprayer refuses until cleanout; an expired lot refuses without override; a winter-diesel sprayer with an undrained boom loses condition in a hard freeze; a cleanout consumes 0.5 h and 200 L.
- Priority: P2 - Medium; residue truth depends on registration.

### K19. Machinery upkeep state seams are unwired: fuel contamination, lay-up, winterisation (M2 L3; 5 findings across 2 audits)
- Root cause: `stampMachineFuelQuality` has no caller; automatic lay-up posts 8,500c with no cash check and re-charges after a free draw-out while `unlay_machine` charges; the winterisation readiness gate is never enabled; a dead neglect helper remains.
- Modules/files: machinery.ts#stampMachineFuelQuality, #fuelQualityUpliftPct, machinery-system.ts#applyMachineLayUp, machinery-logistics.ts#drawMachineFromLayupToolEntry, systems.ts#createStandardSystems, calibration.ts#machineWinterisationDue.
- Representative findings: `consequences/equipment/01-tractors-and-drawbar-implements#F4` - On-board fuel contamination is never stamped; `consequences/equipment/01-tractors-and-drawbar-implements#F5` - Automatic Night lay-up posts without a cash check and re-charges after a free draw-out; `consequences/equipment/01-tractors-and-drawbar-implements#F10` - Winterisation readiness gate is never enabled; `consequences/equipment/02-planters-and-seeding#P2-07` - Winterisation readiness advisory is never enabled
- Fix sketch: Stamp fuel quality at refuel, add a per-machine/crop-year lay-up once-key plus cash check and one paid authority, and enable the winterisation gate in live assembly or delete the option and lat claim.
- Acceptance: contaminated fuel raises burn/wear; one lay-up per machine per winter posts once and draw-out/re-lay posts nothing; cash below 8,500c defers with a notice; a freezing day with unwinterised machines advises.
- Priority: P2 - Medium; small money leaks and dead consequences.

### K20. Low-severity dead helpers, duplicate authorities and unapplied state (L18; 18 findings across 8 audits)
- Root cause: Exported helpers/duplicates have no consumer or a second authority exists (`machineryNeglectUpliftPct`, `assetDebtHaircutPct`, spill/fire observation rows, `combineLossAppliedOnOrder`, `authorizeStorageEntry`, `siloHeatingRiskLots`, dryer plan units, loader fuel stamp, bulk-tank capacity, parlor selection, liner hours, well condition, trough ring, structure occupancy, machine storm stamp); several lat-advertised consequences never reach state or NAV.
- Modules/files: machinery.ts, upkeep.ts#assetDebtHaircutPct, scoring.ts#computeNav, storage-logistics.ts, infrastructure-assets.ts, tools/registry/machinery.ts, dairy-operations.ts, water-rights.ts, water-operations.ts, structures.ts.
- Representative findings: `consequences/equipment/01-tractors-and-drawbar-implements#F9` - Deferred-upkeep asset haircut is never applied to NAV; `consequences/equipment/06-grain-storage-and-drying#P6-03` - `authorizeStorageEntry` is a duplicate, unused entry authority; `consequences/equipment/10-livestock-feed-and-milking-equipment#F1` - Bulk-tank capacity has two authorities; `consequences/equipment/11-irrigation-and-water-equipment#F5` - Well condition has no decay path
- Fix sketch: For each quantity pick one owner and route the live path through it, or delete the duplicate and the lat claim; apply the NAV haircut or remove it; extend status/observation rows to expose persisted state.
- Acceptance: each remaining authority has a single reader/writer; deleting a duplicate changes no seeded outcome; lat claims and runtime agree.
- Priority: P2 - Low individually, but they hide drift between docs and behavior.

### K21. Specialist/catalog capability data only restricts; specialists are dominated (M2 L1; 3 findings across 3 audits)
- Root cause: `deep_till` accepts any `till` implement, so a chisel plow can claim subsoil relief; an empty planter `crop_scope` means unrestricted, so the potato specialist is dominated; `suitableConstructTasks` in the catalog is unread because a hardcoded table is authoritative.
- Modules/files: machine-capability.ts#machineCapabilityVerdict, registry-work-orders.ts#createOperationWorkOrder, equipment.json (potato_planter_4row, planter_8row), application-constraints.ts#ATTACHMENT_CONSTRUCT_SUITABILITY.
- Representative findings: `consequences/equipment/01-tractors-and-drawbar-implements#F6` - Deep-rip relief does not require a subsoiler; `consequences/equipment/02-planters-and-seeding#P2-04` - Specialist potato planter is not required and is dominated; `consequences/equipment/09-loaders-and-attachments#F3` - Catalog `suitableConstructTasks` is unread
- Fix sketch: Gate operations on the scoped/specialist machine or publish per-implement limits, require a specialist scope where one exists (or price an advantage), and derive suitability from the loaded catalog.
- Acceptance: a field cultivator is refused for a 45 cm deep rip; planting potato with a non-potato planter is refused or priced lower; a catalog edit changes the construct gate.
- Priority: P2 - Medium; specialist capital has no payoff.

### K22. Specialty harvest operations and branches are unreachable (L3; 3 findings across 1 audit)
- Root cause: `cut_flowers` orders are never created (flower harvest books as `harvest` with `machine_operator`), no sugar-beet-scoped header exists so the lifter-breakage branch cannot fire (and there is no defoliation pass), and no caller passes `diggerTypeId`/stone state into the bruise overlay.
- Modules/files: scheduler/work-orders.ts#WORK_ORDER_OPERATIONS, scheduler/index.ts#SPECIALTY_FOR_OPERATION, crop-completion-harvest.ts#lifterBreakagePct, crop-quality.ts#harvestQualityOverlay.
- Representative findings: `consequences/equipment/08-root-and-specialty-harvest#F5` - Non-scoped digger bruise seam has no live caller; `consequences/equipment/08-root-and-specialty-harvest#F6` - `cut_flowers` work-order operation and `flower_cutter` specialty are unreachable; `consequences/equipment/08-root-and-specialty-harvest#F7` - Sugar-beet lifter-breakage branch is unreachable and no defoliation pass exists
- Fix sketch: Map flower harvest to the `flower_cutter` specialty (or create `cut_flowers` orders), add a defoliation operation that settles topping quality, and thread the digger id/stone state into the overlay or delete the branches.
- Acceptance: an unspecialized hand is refused for flower cutting; late beet lift without defoliation takes a measurable penalty; a generic digger on potato adds bruise.
- Priority: P2 - Low; dead specialty capital and branches.

## Cross-cutting root causes
- Gates and helpers implemented but never wired (no producer and/or no outlet) - K2, K3, K4, K6, K9, K15, K17, K20.
- Caller-declared labels accepted as physical truth - K10, K11, K13, K15.
- Automatic Night postings bypass a shared affordability/once-key decision - K1, K14, K19.
- Calibration/configuration resolved against the wrong machine or only partially consumed - K5, K18, K21.
- Duplicate authorities for one quantity - K19, K20.

## Backlog overlap hints
- Machinery maintenance, cleaning and lay-up - likely overlaps CORE_BACKLOG modules: machinery-labor, finance-night.
- Outlet quality/residue refusals - likely overlaps CORE_BACKLOG modules: marketing-channels, compliance-trade.
- Harvest, hauling and storage chains - likely overlaps CORE_BACKLOG modules: crop-operations, scheduler, state-seams.
- Irrigation and water equipment - likely overlaps CORE_BACKLOG modules: land-water.
- Stored crops, flowers, livestock feed/milking - likely overlaps CORE_BACKLOG modules: livestock-systems, flowers.
- Predation, storm damage, protected cultivation, sensors - likely overlaps CORE_BACKLOG modules: environmental-systems, events-markets, precision-agronomy.

## Context notes
- Audit refs are relative to `prompt_results/`; every finding is source-verified and runtime at seeds 1/2/3 and 365/730 days was NOT re-probed.
- Richest audits: 01 (12 findings, 3 High), 03 (10), 07/08 (9 each), 04/05/09 (7-8 with deep subsystem detail).
- Audit inconsistency needing adjudication: 08 and 09 assert the fire/spill seams are live on the shared fleet path (`recordMachineSpill` -> `contain` -> `clean` -> `settle`), while 01 F3, 04 P4-08 and 07 P7-05 report `recordMachineSpill` has no caller. One owner should decide which is current.
- Prior claims explicitly marked resolved/invalidated: 03 FB-EQ03-02/03 invalidated; 05 FB-EQ05-03 invalidated; 10 NEW-01 resolved; 12 F12-4/F12-5 resolved; 13 F13-1/F13-3/F13-4 resolved; 14 F14-3/F14-4 resolved.
- By-design guard-only findings not clustered: 06 P6-06 (heat-damage path guard-only; keep the 60 C ceiling) and 07 P7-08 (cut-window advice advisory only).
- 07 P7-09 is committed-artifact evidence only (no forage implement in `starting_fleet`) and needs an owner decision: add an opening implement or state the acquisition-first premise.
- No finding in this chunk was unlabelled or unverifiable; the only non-source evidence is 07 P7-09 (committed artifact).
