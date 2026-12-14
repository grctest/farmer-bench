# Digest C03 - machinery-equipment-core
Scope: 14 audits (entity-readiness/equipment). Severity totals: C3 H8 M39 L40 I0.
Audits digested: root-storage-cellar, row-crop-tractor-150, row-crop-tractor-300, row-hoe, second-grain-truck, self-propelled-sprayer, skid-loader, skid-loader-blade, skid-loader-bucket, skid-loader-forks, stone-picker, subsoiler, tmr-mixer, utility-tractor-75

## Clusters
### K1. Construct condition gain is unpriced - money mint (Critical; 3 findings across 3 audits)
- Root cause: `applyStructureConstruction` grants the full 10% condition gain for any completed construct order without reading acres, hours, machine or materials, while `createOperationWorkOrder` accepts any `acres` in `(0, field.acres]`; `sell_structure` then cashes the condition-scaled resale, so a 0.1-acre order repeated to condition 100 mints ~1.07M¢ for a few hundred cents of fuel/wear.
- Modules/files: infrastructure-assets.ts#applyStructureConstruction, registry-work-orders.ts#createOperationWorkOrder, registry-work-order-zones.ts:213, structures.ts#sell_structure
- Representative findings: `skid-loader-bucket#EQ-C1` - Construct condition gain is not priced by work performed; it is a value mint; `skid-loader-blade#EQ-C1` - Construct condition gain is not priced by work performed; `skid-loader-forks#EQ-C1` - Construct condition gain is not priced by work performed
- Fix sketch: Scale the gain by completed work fraction (order.acres/field.acres or persisted hours) and require a machine-hours stamp, or charge proportional materials in createOperationWorkOrder; make NAV and the sale quote read one condition basis.
- Acceptance: a full-field construct with a delivered loader raises barn condition by 10 and posts the matching cost; a 0.1-acre construct cannot raise condition by 10 or net a positive construct-then-sell cash gain.
- Priority: P0 - repeatable money mint and state corruption across the core construct loop.
### K2. Loader subTask/actualLoadT gate unreachable (High; 3 findings across 3 audits)
- Root cause: the loader suitability/overload/operator gate runs only when `constructEffect?.subTask !== undefined`, but `subTask` has no writer in `src/` and `actualLoadT` has no `createWorkOrder` caller; only `configure_machine` reads caller values.
- Modules/files: scheduler/machine-capability.ts#machineCapabilityVerdict (line 440), scheduler/work-orders.ts:365/652, registry-work-orders.ts#createOperationWorkOrder
- Representative findings: `skid-loader-bucket#EQ-H1` - Loader suitability, overload and operator diagnostics are unreachable from work orders; `skid-loader-blade#EQ-H1` - Blade suitability/overload/operator gate unreachable; `skid-loader-forks#EQ-H1` - Forks suitability/overload/operator gate unreachable
- Fix sketch: Stamp validated `subTask`/`actualLoadT` from `start_work_order` into the construct effect (reuse `CONSTRUCT_SUB_TASKS`) and pass `actualLoadT` into `createWorkOrder`.
- Acceptance: `subTask: 'grade'` with the blade records `loaderDiagnostics`; `subTask: 'dig'` with the blade is refused `WRONG_ATTACHMENT`.
- Priority: P1 - advertised safety/overload capability is dead and attachment mismatches dispatch.
### K3. Construct capability checked against whole catalog (High; 3 findings across 3 audits)
- Root cause: `machineCapabilityVerdict` builds `fleetCaps` by looping every catalog machine, so `construct` passes for any bound machine even with no construct-capable implement.
- Modules/files: scheduler/machine-capability.ts (~365-375); compare the `mountedOperation` branch used for till/roll/weed
- Representative findings: `skid-loader-bucket#EQ-H2` - Construct capability is checked against the whole catalog, not the bound machine; `skid-loader-blade#EQ-H2` - Construct capability checked against the whole catalog; `skid-loader-forks#EQ-H2` - Construct capability checked against the whole catalog
- Fix sketch: Require `boundEquip?.capabilities` (or the bound attachment's) to include `order.operation` before accepting.
- Acceptance: loader + bucket binds and runs construct; a utility tractor with no construct implement is refused `NO_CAPABLE_EQUIPMENT`.
- Priority: P1 - a machine without construct capability completes construct work and claims the structure gain.
### K4. Cellar holding climate supplied by caller (High; 1 finding across 1 audit)
- Root cause: `store_root_crop` accepts caller temperature/humidity, range-checks only, and persists them as cellar truth; there is no weather/ventilation/structure-derived microclimate and out-of-band values are an advisory alert, not a refusal, so 7 C / 92% always yields the minimum cellar multiplier.
- Modules/files: registry/storage.ts#store_root_crop (2793+), #configure_root_store (3201-3350), engine/crop-quality.ts#advanceStoredCropQuality (1428-1470)
- Representative findings: `root-storage-cellar#RC-05` - Caller-reported cellar temperature/humidity drive decay
- Fix sketch: Derive holding temperature/humidity from state (weather, ventilation hours, structure condition) with provenance; at minimum refuse out-of-band readings and echo caller values as ignored.
- Acceptance: a warm unventilated July cellar decays faster than a cold ventilated one and a caller's 7 C claim is ignored; a genuinely cold ventilated store still gets the low multiplier.
- Priority: P1 - the storage quality model is caller-controlled and cannot be wrong downward.
### K5. Fuel-tank capacity stamps diverge from catalog (High, Medium; 4 findings across 4 audits)
- Root cause: Fuel capacity comes from defaults, not catalog rows: loader attachments get a phantom 70 L tank although `fuel_capacity_l` is null, while `mix_tmr` burns from a hardcoded 100 L tank it never stamps, so `refuel` refuses the TMR wagon and the mix loop dead-ends at reserve.
- Modules/files: machinery.ts#loaderFuelStamp, machinery.ts#defaultFuelCapacityL, machinery-system.ts#createMachinerySystem, registry/inputs.ts (`mix_tmr`, `TMR_DEFAULT_TANK_CAPACITY_L`), machinery-logistics.ts#refuelToolEntry
- Representative findings: `tmr-mixer#TMR-F01` - Wagon fuel cannot be refuelled; the mix loop dead-ends; `skid-loader-bucket#EQ-M2` - Loader attachments receive a phantom 70 L fuel tank; `skid-loader-forks#EQ-M2` - Loader attachments receive a phantom 70 L tank; `skid-loader-blade#EQ-M2` - Loader attachments receive a phantom 70 L tank
- Fix sketch: Stamp a tank only from a positive catalog capacity (or tag implements non-fuel-regime); publish a real TMR tank or draw from the bound tractor, stamp it when mixing, and let refuel fill it.
- Acceptance: mix, drain, refuel, mix again succeeds and the loader refuels/starts in winter; refuel on an attachment is refused `NO_FUEL_TANK` with no fuel-based cold-start risk and a null-tank implement never burns fuel.
- Priority: P1 - one High blocks the core ration loop; the phantom tank creates pseudo-engine state.
### K6. Cold-exposure annual cap absent (7 Medium, 3 Low; 10 findings across 10 audits)
- Root cause: The Night pass keeps charging 8%-capped cold exposure past any sixth night, damped only by `max(0.1, 1/(1 + coldExposureCount × 0.25))`; no persisted annual counter or refusal exists, so loss is unbounded across a winter.
- Modules/files: machinery-system.ts#applyMachineColdExposure (2606-2700, 2667-2686), machinery.ts#machineColdExposureLossPct (1688-1705)
- Representative findings: `stone-picker#COLD-EXPOSURE-CAP` - six-night annual cap absent; `self-propelled-sprayer#SP-03` - Brief's 6-exposure/year cold cap is not enforced; `row-crop-tractor-150#RT1-03` - Brief's 6-exposure/year cold cap is not enforced; `second-grain-truck#S25-F05` - No hard six-exposure annual cap
- Fix sketch: Persist charged-night count per machine-year, refuse/zero the charge at `coldExposureCount >= 6`, and keep the reset at year rollover.
- Acceptance: night 7 charges zero and night 6 still charges, with the count reset next year index; a laid-up machine charges zero and two exposures on one day charge once.
- Priority: P1 - affects 10 of 14 audits and the same defect is rated Medium in 7 and Low in 3.
### K7. Used purchase posts day-0 NAV far below price (Medium; 7 findings across 7 audits)
- Root cause: Used listing prices are not derived from the appraisal basis; `realisticResaleValueCents` applies wear+age+dealer haircut to full-condition value, so day-0 NAV books at roughly half the price paid.
- Modules/files: machinery.ts#realisticResaleValueCents (618-634), registry/machinery.ts#buy_machine (1180-1225), transaction-friction.ts#appraisalResaleCents (127-142), equipment.json
- Representative findings: `row-crop-tractor-150#RT1-01` - Used purchase posts a day-0 NAV far below its price; `self-propelled-sprayer#SP-01` - Used purchase posts a day-0 NAV far below its price; `stone-picker#USED-BASIS` - used stone picker NAV is under half its price; `subsoiler#USED-BASIS` - used subsoiler NAV is under half its price
- Fix sketch: Price used units from the appraisal basis plus a stated margin (or mint consistent condition/`fullConditionValueCents`) and disclose the write-down before the debit.
- Acceptance: day-0 NAV is within the declared dealer margin of the price paid; leased units stay NAV 0 and no used flip mint exists.
- Priority: P1 - silent capital loss on every used purchase across 7 audits.
### K8. Routine service raises NAV beyond cost (Medium; 4 findings across 4 audits)
- Root cause: `runScheduledMaintenance` restores condition and hence NAV, but service is priced by `machineMaintenanceCostCents` rather than the condition-gain repair basis, so NAV gain exceeds the posted cost.
- Modules/files: machinery-system.ts#runScheduledMaintenance (2707-2800), machinery.ts#machineMaintenanceCostCents (292-299)
- Representative findings: `row-crop-tractor-150#RT1-05` - Routine service raises NAV far beyond its cost; `self-propelled-sprayer#SP-08` - Routine service raises NAV far beyond its cost; `utility-tractor-75#UT-05` - Routine service raises NAV far beyond its cost; `row-crop-tractor-300#RT3-05` - Routine service raises NAV far beyond its cost
- Fix sketch: Price service from the condition-gain repair basis or cap the restored condition.
- Acceptance: NAV gain <= posted service cost; service still resets hour and odometer clocks.
- Priority: P1 - NAV inflation exploit on 4 machines.
### K9. Unowned attachment satisfies configure and scoping (Medium; 4 findings across 4 audits)
- Root cause: `configure_machine` stamps a catalog attachment id without an owned fleet record and `machineCapabilityVerdict` matches `requiredAttachmentId` against that label, while an explicit `attachmentId` at activation is ownership-checked, so the paths disagree.
- Modules/files: machinery-configure.ts#configureMachineToolEntry (139-176, 528-548), machine-capability.ts (374-389), registry-work-order-activation.ts#resolveMachineBinding (1249)
- Representative findings: `skid-loader#SKL-F01` - Configure accepts an unowned catalog attachment; `skid-loader-bucket#EQ-M1` - An unowned attachment label satisfies configuration and construct scoping; `skid-loader-blade#EQ-M1` - Unowned attachment label satisfies configuration/scoping; `skid-loader-forks#EQ-M1` - Unowned attachment label satisfies configuration/scoping
- Fix sketch: Only accept attachment ids that resolve to an owned fleet record (or mark a yard-preview stamp that capability checks ignore).
- Acceptance: owning then configuring keeps working; unowned attachment + scoped order is refused `IMPLEMENT_INCOMPATIBLE` with `enablingTool: buy_machine`.
- Priority: P1 - bypasses 150-180k¢ capital lines and uses the attachment's working width.
### K10. Failed-structure spoilage skipped for root lots (Medium; 1 finding across 1 audit)
- Root cause: Root lots are skipped by market-system spoilage and crop-quality uses `rootStructureConditionFactor`, not `failedStorageSpoilageFactor`, so a failed asset with high condition has no effect while a healthy low-condition structure over-spoils.
- Modules/files: market-system.ts:610-625, crop-quality.ts:1428-1435, infrastructure-assets.ts:1205-1233
- Representative findings: `root-storage-cellar#RC-04` - Failed-structure spoilage does not reach root lots
- Fix sketch: Multiply root decay by `failedStorageSpoilageFactor(state, structure.id)` in the authoritative Night path, keeping condition as a separate term.
- Acceptance: a failed asset adds the published +0.25 step; a healthy asset leaves loss unchanged.
- Priority: P2 - published failure consequence is not applied.
### K11. Elevator queue idle quoted but not posted (Medium; 1 finding across 1 audit)
- Root cause: `haul_load` returns `queueIdleCents` but `settle_elevator` only defers; only `sell_spot` posts the idle charge, so both trucks share a queue and never pay the quoted wait.
- Modules/files: registry/logistics.ts (`haul_load`, `settle_elevator`), elevator.ts#queueIdleCostCents
- Representative findings: `second-grain-truck#S25-F03` - Elevator queue idle is quoted but not posted
- Fix sketch: Post the idle charge once per work order at settlement with a replay key, mirroring the spot-sale posting.
- Acceptance: cash matches the quote and a retry is `ALREADY_SETTLED` with no second charge; a zero-queue load posts nothing.
- Priority: P2 - quoted cost silently not charged.
### K12. Catalog travel speed governs switch trips only (Medium, Low; 5 findings across 4 audits)
- Root cause: `travelSpeedKphFor` (30 kph fallback) is consumed only for switch travel; field time stays implement/geometry-governed, so the published catalog speed is not a field authority (F-EQ-03), and `checkMachineConfigure` has no over-power advisory when tractor power greatly exceeds the implement requirement.
- Modules/files: machinery.ts#travelSpeedKphFor (843-860), #FALLBACK_TRAVEL_SPEED_KMH (835), #checkMachineConfigure (885-1000, 975-984)
- Representative findings: `row-crop-tractor-150#RT1-04` - 30 kph governs switch travel only; `row-crop-tractor-300#RT3-04` - 30 kph governs switch travel only; `self-propelled-sprayer#SP-04` - Switch-trip speed only; field speed not a catalog authority; `utility-tractor-75#UT-04` - 30 kph governs switch travel only
- Fix sketch: Use catalog speed in field-work time or publish the narrower switch-only scope; add the non-blocking over-power advisory (`row-crop-tractor-300#RT3-08`).
- Acceptance: a 0.5 h switch at 30 kph charges 15 km while field duration stays implement-governed; a T1 implement on the 300-hp unit returns the advisory and a matching implement returns none and still binds.
- Priority: P2 - scope/documentation gap, no economic exploit.
### K13. Sprayer calibration consequences incomplete (Medium, Low; 2 findings across 1 audit)
- Root cause: `overlapWastePct` returns zero whenever RTK is installed regardless of persisted pass geometry, and over-application posts cash waste without drawing extra chemical from the product lot.
- Modules/files: calibration.ts#overlapWastePct (359-362), machinery-system.ts (1286-1291), machinery-system.ts#applyCalibrationConsequences (1281-1330)
- Representative findings: `self-propelled-sprayer#SP-05` - RTK overlap: overlap waste is zero whenever RTK is installed; `self-propelled-sprayer#SP-10` - Over-application posts cash waste but does not draw extra chemical inventory
- Fix sketch: Derive overlap from guidance/pass geometry or document RTK as eliminating it; draw the extra litres from the product lot or document the cash-only model.
- Acceptance: an overdue sprayer without RTK posts overlap waste and an overdue pass reduces the lot by `rate + extraL`; a calibrated RTK pass posts none and consumes only the planned litres.
- Priority: P2 - partial mechanic, cash and inventory disagree.
### K14. Cure phase missing; cure band penalized as warm (Medium; 1 finding across 1 audit)
- Root cause: Cure/hold is lot-day arithmetic with no cure state machine; `curingDays` is persisted but never staged, any temperature above 10 C is scored as a warm-storage penalty including the documented 13-16 C cure band, and the 10-14 / 7-14 day timers are not enforced separately.
- Modules/files: crop-quality.ts#rootCellarConditionMultiplier (1146-1181), #potatoCellarRotSharePct (1189-1215), curingDays persistence (130-240, 945, 974)
- Representative findings: `root-storage-cellar#RC-03` - Cure/hold is lot-day arithmetic; the 13-16 C cure band is penalized as warm
- Fix sketch: Persist a cure phase with a band and timer, transition to hold, and apply the appropriate multiplier per phase.
- Acceptance: curing 14 days at 14 C then holding at 7 C yields less rot than 30 days at 14 C; staying at 14 C past cure still accrues the warm penalty.
- Priority: P2 - documented cure practice is actively penalized.
### K15. Built root store NAV ignores damage (Medium; 1 finding across 1 audit)
- Root cause: Built structures lack `fullResaleValueCents`, so `structureNavBasisCents` carries build cost while sale pays the condition-scaled share; a storm-damaged or failed cellar is still booked at full cost.
- Modules/files: operations.ts:588-595, scoring.ts#structureNavBasisCents (454-461), #structureWriteDownCents (463-483), structures.ts#structureSaleGrossCents (161-168)
- Representative findings: `root-storage-cellar#RC-06` - Built root stores have no full-condition basis, so NAV ignores damage
- Fix sketch: Stamp the full-condition basis at build or route the build through `applyStructureConditionWrite`.
- Acceptance: damaged NAV equals the sale basis; a pristine cellar keeps full value.
- Priority: P2 - NAV/sale basis split, no immediate mint.
### K16. Grain-haul distance, test weight and capacity math disagree (Medium, Low; 3 findings across 1 audit)
- Root cause: Road haul burns one-way destination distance per load (the return leg is never burned), every crop is weighed at 56 lb/bu so heavy grain can pass overweight, and `truckCapacityBu` rounds differently from `haulLoadGate`.
- Modules/files: machinery-system.ts#roadHaulBurnL, crop-haul.ts#haulLoadGate, scheduler/index.ts#haulComplianceVerdict, elevator.ts#truckCapacityBu (893 vs 892)
- Representative findings: `second-grain-truck#S25-F01` - Road-haul fuel charges one-way distance per load; `second-grain-truck#S25-F02` - Payload/GVW/axle math uses 56 lb/bu for every crop; `second-grain-truck#S25-F07` - Truck capacity rounding disagrees with the gate
- Fix sketch: Burn round-trip distance; thread `publishedTestWeightBandForCrop` into the gate and load count; share one floor-based capacity helper.
- Acceptance: fuel scales with loads and a round trip; wheat is refused at fewer bushels than corn with a 56 lb/bu fallback; 893 bu is never priced as a legal load while 892 bu is one load.
- Priority: P2 - accounting drift; the same truck subsystem is shared with the first grain truck outside this chunk.
### K17. Root storage build action registered in operations domain (Medium; 1 finding across 1 audit)
- Root cause: `build_root_storage` registers under `domain: 'operations'` while only load/configure/entry actions live in `storageToolEntries`, though the prompt requires build and load in storage.
- Modules/files: operations.ts:527, storage.ts#storageToolEntries
- Representative findings: `root-storage-cellar#RC-01` - Build action is in the operations domain, not storage
- Fix sketch: Move or alias the entry into `storageToolEntries` with a single registration.
- Acceptance: storage lists `build_root_storage` and `store_root_crop`; no duplicate action registration across domains.
- Priority: P2 - discoverability/contract gap, tool still functional.
### K18. Row-hoe agronomic gates are generic (Medium, Low; 2 findings across 1 audit)
- Root cause: Mechanical passes persist `field.weedResistance` but herbicide resistance derives only from spray orders, so hoe passes earn no rotation credit; the row-spacing gate is a generic 0.3 m floor because the catalog publishes no hoe spacing or track width.
- Modules/files: crop-operations.ts:179-250/1693, agronomy.ts#fieldMoaResistance:620, registry-work-order-activation.ts:865-880
- Representative findings: `row-hoe#WEED-01` - cultivation does not move herbicide-resistance state; `row-hoe#HOE-01-PARTIAL` - row-spacing gate is a generic floor
- Fix sketch: Add a bounded rotation credit or combined resistance readout; publish hoe row-spacing/track width and compare it with the planted rows.
- Acceptance: a resistant field shows relief after hoe passes and the next spray reflects it; a mismatched hoe is refused with both numbers while a matched hoe proceeds and a field without row metadata books the pass with a disclosed assumption.
- Priority: P2 - agronomy interaction is partial.
### K19. Stone state not wired to quality or readouts (Medium, Low; 3 findings across 1 audit)
- Root cause: Stone load is priced only as dockage and never fed into `potatoBlightQuality` (which takes only pressure); `stoneStatePct` has no production caller; the "gate skipped when stoneLoad is undefined" caveat is stale because undefined normalizes to 0 and is refused.
- Modules/files: crop-quality.ts#potatoBlightQuality (106-109), #harvestQualityOverlay (840-854), crop-completion-harvest.ts:690-710, harvest.ts:120/875, registry-work-orders.ts:519
- Representative findings: `stone-picker#STONE-01` - stone load does not reach `potatoBlightQuality`; `stone-picker#HARVEST-STONE-STATE-UNWIRED` - `stoneStatePct` has no production caller; `stone-picker#STONE-02-CAVEAT` - "gate skipped when stoneLoad is undefined" is stale
- Fix sketch: Feed persisted stone load into potato quality (or correct the claim to dockage-only), remove or wire `stoneStatePct`, update the caveat list, and add an undefined-load regression.
- Acceptance: a potato lot at stone load 3 grades no better than load 0 and the readout names the stone term; a non-stone crop's blight quality is unchanged and dockage is not counted twice.
- Priority: P2 - advertised crop interaction is partial; one stale claim to retire.
### K20. Cold wear constant and lay-up branch drift (Low; 15 findings across 10 audits)
- Root cause: `COLD_WEAR_MULTIPLIER` is 4 while the brief says 2, and `const automatic = true` makes the explicit lay-up request branch dead, implying a `lay_up_machine` path twice.
- Modules/files: machinery.ts#COLD_WEAR_MULTIPLIER (206), machinery-system.ts (453-456), machinery-system.ts#applyMachineLayUp (2477)
- Representative findings: `row-crop-tractor-150#RT1-02` - Cold wear factor is 4, not the brief's 2; `subsoiler#COLD-WEAR-VALUE` - prompt says cold wearFactor 2; source says 4; `stone-picker#LAYUP-DEAD-BRANCH` - explicit-request lay-up branch is unreachable; `tmr-mixer#TMR-F05` - `applyMachineLayUp` request branch unreachable
- Fix sketch: Settle one authority for the cold constant (brief or source), and make `automatic` a real predicate or delete the dead branch and notice.
- Acceptance: a freezing pass matches the documented constant and warm wear stays 0.5; with automatic lay-up disabled requested units lay up and others notice.
- Priority: P2 - doc/constant mismatch and dead code, no economic exploit.
### K21. Tyre notice overclaims compaction (Low; 4 findings across 4 audits)
- Root cause: The tyre notice lists compaction effects that are never applied.
- Modules/files: machinery-system.ts:1473-1483
- Representative findings: `row-crop-tractor-150#RT1-07` - Tyre notice claims compaction that is not applied; `row-crop-tractor-300#RT3-07` - Tyre notice claims compaction that is not applied; `self-propelled-sprayer#SP-07` - Tyre notice claims compaction that is not applied; `utility-tractor-75#UT-07` - Tyre notice claims compaction that is not applied
- Fix sketch: Remove the compaction clause or apply a bounded compaction effect.
- Acceptance: the notice lists only applied effects; overdue tyres still raise burn 8%.
- Priority: P2 - misleading notice only.
### K22. Observation omits service and attachment state (Low; 3 findings across 3 audits)
- Root cause: `projectInfrastructureView` omits `engineHours`, `hoursUntilService`, `serviceDue`, `attachmentId` and `configure`, and service due sets no enabling tool, while `get_machinery_status` publishes them all.
- Modules/files: observe-views.ts#projectInfrastructureView vs the machinery status view
- Representative findings: `skid-loader-blade#EQ-L1` - Observation omits hours, service due and attachment state; `skid-loader-bucket#EQ-L1` - Observation omits hours, service due and attachment state; `skid-loader-forks#EQ-L1` - Observation omits hours, service due and attachment state
- Fix sketch: Add the fields plus `enablingTool: 'schedule_maintenance'` when `machineServiceOverdue(machine)`.
- Acceptance: an overdue attachment shows `serviceDue: true` with the tool; a serviced one shows none.
- Priority: P2 - agent-visible prerequisites are hidden.
### K23. storageCapacityAvailable misdocumented as machine capacity (Low; 4 findings across 4 audits)
- Root cause: The brief reads as tractor/sprayer capacity, but the helper reports stored-lot bin capacity only.
- Modules/files: storage-logistics.ts#storageCapacityAvailable (775-780)
- Representative findings: `row-crop-tractor-150#RT1-06` - `storageCapacityAvailable` is not tractor capacity; `row-crop-tractor-300#RT3-06` - `storageCapacityAvailable` is not tractor capacity; `self-propelled-sprayer#SP-06` - `storageCapacityAvailable` is not sprayer capacity; `utility-tractor-75#UT-06` - `storageCapacityAvailable` is not tractor capacity
- Fix sketch: Correct the brief; no source change.
- Acceptance: a full bin reports 0 available; a machine does not change stored-lot capacity.
- Priority: P2 - documentation-only.
### K24. Subsoiler claims vs behavior (Low; 2 findings across 1 audit)
- Root cause: The documented crop benefit is actually the soil-grading factor (no water/nutrient uptake reader of `rootingDepthCm`/`deepCompaction` exists), and an untrafficable field is refused rather than queued.
- Modules/files: soil-grading.ts:549-551, crop-completion-harvest.ts:700, registry/field-work.ts:195-205
- Representative findings: `subsoiler#UPTAKE-CLAIM-NUANCE` - the crop benefit is the soil-grading factor, not uptake; `subsoiler#TRAFFIC-REFUSAL-VS-QUEUE` - untrafficable field is refused, not queued
- Fix sketch: Correct the documentation to soil grading and either queue the order or document the refusal with an enabling tool.
- Acceptance: the readout names soil grading, and a traffic refusal is documented as an explicit refusal.
- Priority: P2 - claim drift, owner may prefer to document rather than implement.
### K25. TMR top-dress has no health/SCC effect (Low; 1 finding across 1 audit)
- Root cause: The TMR top-dress is a flat +10% milk multiplier; skipping it is an opportunity cost, not a health penalty, while ration incompleteness is the separate real multiplier.
- Modules/files: livestock-tick-helpers.ts (milk multiplier while `fedTMRUntilDay` covers the day), livestock-ration.ts#evaluateRation
- Representative findings: `tmr-mixer#TMR-F02` - TMR top-dress has no health/SCC effect
- Fix sketch: Wire a health/SCC penalty if the design intends one; otherwise document the top-dress as a yield bonus only.
- Acceptance: a TMR-fed herd shows the documented health delta; no TMR yields exactly base milk with no SCC change.
- Priority: P2 - needs an owner decision on intended design.
### K26. Root-store boundary validation is loose (Low; 2 findings across 1 audit)
- Root cause: Store capacity compares float cwt sums against a float capacity (`CWT_PER_TONNE = 22.046226`), and an explicit structure id may be any unique string (e.g. `silo`) that collides with infrastructure asset ids used by id-keyed helpers.
- Modules/files: storage-logistics.ts:136-160, #nextRootStructureId (220-233), operations.ts:580-587, store_root_crop capacity compare
- Representative findings: `root-storage-cellar#RC-07` - Floating cwt conversion at an exact-capacity boundary; `root-storage-cellar#RC-08` - Explicit structure id is unconstrained
- Fix sketch: Compare on one rounded integer basis with an explicit tolerance; require a root prefix and reject collisions with infrastructure asset ids.
- Acceptance: an exactly-full store accepts the last tonne lot and capacity + 0.01 cwt is refused; `ROOT-STORE-7` is accepted and `silo` is refused with `VALIDATION_ERROR`.
- Priority: P2 - boundary correctness and id namespace hygiene.

## Cross-cutting root causes
- Shared appraisal/NAV basis missing - K1, K7, K8, K15: listing price, book NAV, service gain and sale quote each use a different basis.
- Cold-exposure counter is not persisted per machine-year - K6, K20: the same cold path owns the cap, the wear constant and the dead lay-up branch.
- Capability and ownership checks trust labels or the whole catalog instead of the bound fleet machine - K2, K3, K5, K9.
- Fuel capacity stamped from defaults rather than catalog rows - K5 (phantom loader tank and missing TMR tank are the same stamping defect in opposite directions).
- Advertised effect not applied - K20, K21, K23, K24, K25: notices, briefs and docs claim mechanics the source does not implement.
- Root-store quality model is separate from the general storage path - K4, K10, K14, K15, K17, K26.

## Backlog overlap hints
- machinery / machinery-repair - likely overlaps CORE_BACKLOG: B014 (construction/wear math), B016 (per-attachment economics), B288/B292/B296 (wear, fuel, service, breakdown), B001/B013/B328/B336 (repair quotes, depreciation).
- scoring / finance - B020 (NAV basis vs resale), B002 (storm damage and NAV), B396 (resale anchors vs cash realisation), B185 (equipment loan).
- storage-logistics - B015 (configure-before-bind), B186 (scheduler work-order binding), B318 (construct work-order binding), B384 (root-store capacity), B223 (56 lb/bu grain handling), B238/B244 (storage and spoilage).
- machinery (speed/fuel) - B294/B302 (catalog speed switch-only), B312/B316 (distance fuel accounting, default bushel weights), B310 (axle/GVW limits).
- machinery (resistance/stone) - B372/B375 (herbicide-resistance persistence), B363/B364/B365 (stone load, potato bruise/blight, below-ceiling gate), B382 (potato cure and grade).
- livestock / input-market / weather - B326/B327 (mixer tank default, calibration debit), B329 (milk curve, SCC response), B317 (structure condition and resale), B321 (lay-up).

## Context notes
- Richest audits: skid-loader-bucket (125 lines, quantified money mint at ~1.07M¢), self-propelled-sprayer (9 findings), row-crop-tractor-300 (8), root-storage-cellar and stone-picker (7 each, with source line refs and stage tables).
- The skid-loader-blade/bucket/forks reports are near-identical and share EQ-C1/H1/H2/M1/M2/L1 ids; each defect is counted once above.
- second-grain-truck states it shares the grain-truck subsystem; S25-F01/F02/F03 almost certainly recur in the first grain truck (outside this chunk).
- Stale claim marked resolved: stone-picker STONE-02-CAVEAT - the prior "gate skipped when stoneLoad is undefined" caveat no longer holds (undefined normalizes to 0 and is refused).
- Audit inconsistency: subsoiler cites `realisticResaleValueCents` at machinery.ts:1189-1213 while tractor/sprayer/stone audits cite 618-634 for the same symbol; the cold-cap defect is Medium in 7 audits and Low in 3; row-hoe and subsoiler stage tables number stages differently. Re-check line refs before patching.
- No runtime reproduction: all findings are static source re-derivations ("no runtime probe" in the tractor/sprayer/utility audits); profit/repeatability is marked "Not verifiable" in row-hoe, stone-picker and subsoiler. Items needing owner decisions: cold wear constant (2 vs 4), storageCapacity brief, TMR top-dress health intent, RT300 over-power advisory, subsoiler uptake claim.
