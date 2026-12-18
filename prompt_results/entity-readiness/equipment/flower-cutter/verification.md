# Verification — The flower cutter (`flower_cutter`)

## What was verified

Every material claim in this pack is labelled with one evidence class:

| Class | Meaning | Used here for |
|---|---|---|
| **source-verified** | Read from current `src/` this session | registry entries, handlers, engine mutations, constants, gates, arithmetic |
| **committed-artifact** | Checked-in catalog / reference data | `equipment.json#flower_cutter` literals, crop cut windows and prices, opening fleet |
| **runtime-probed** | From an executed dispatcher run | **nothing** |
| **historical** | Earlier audit or changelog statement | prior finding IDs and prompt-note caveats, never as proof of current status |

This is a source-only audit. No `bun test`, full check chain, live model provider, or fixed-seed dispatcher probe was run. A fixed-seed 365-day run was **not** executed, so runtime success is never claimed. Source arithmetic establishes defects/impossibilities only.

## Audit frame (declared, not executed)

Seed `3`, ruleset `standard`, opening scenario = committed starting farm (75 hp + 150 hp tractors in `equipment.json#starting_fleet`), horizon 365 days / 1,460 ticks, four phases/day. The frame is used to read source constants and gates; it is not evidence that a path succeeds.

## Source and corpus inspected

- Design docs (non-test): all non-test Markdown directly under `lat.md/` read for this session, with emphasis on `machinery-labor.md`, `scheduler.md`, `flowers.md`, `crop-operations.md`, `weather.md`, `finance.md`, `events-markets.md`, `land-water.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `enterprise-economics.md`, `invariants.md`, `scoring.md`, `state-model.md`; plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/`/`deferred/` were not used to establish status.
- Pack-specific source:
  - `catalog/data/equipment.json#flower_cutter`, `catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#parseEquipmentCatalog`, `#validateMachine`, `#assertOperationCoverage`
  - `tools/registry/machinery.ts#get_machinery_status`, `#buy_machine`, `#lease_machine`, `#sell_machine`, `#machineryToolEntries`
  - `engine/equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`, `#machineTierAllowedFor`
  - `engine/machinery.ts#checkMachineConfigure`, `#headerCoversCrop`, `#weatherWearMultiplier`, `#machineWorkRateFactor`, `#applyMachineWear`, `#breakdownHazard`, `#machineFuelBurnL`, `#machineHoursUntilService`, `#resaleValueAtCondition`, `#realisticResaleValueCents`, `#auctionRealisedGrossCents`, `#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`, `#COLD_WEAR_MULTIPLIER`, `#equipmentLeadTimeDays`, `#machineAvailableOrdinal`, `#machineGrounded`, `#withRecomputedResale`
  - `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, `#harvestImplementCoversCrop`; `engine/application-constraints.ts#flowerHarvestHeaderAllowed`, `#headerCompatibilityForCrop`
  - `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`, `#coverageGridForOrder`, `#commitZone`; `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`, `#operatorQualifiedForOperation`, `#runScheduler`, `#postWorkOrderCosts`
  - `engine/workforce.ts#WORKER_SPECIALTIES`, `#workerSkillFactor`; `engine/labor.ts#postFlowerCutLabour`, `#flowerCutHoursForAcres`, `#flowerCutBookedHours`, `#FLOWER_CUT_STEM_CUT_RATE`, `#fatigueGainForHours`, `#workerAvailable`, `#settleWorkerPay`, `#ownerLaborCostCents`; `engine/labor-system.ts#createLaborSystem` (603)
  - `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `#applyFlowerHarvestCompletion`; `engine/crop-completion-harvest.ts#applyHarvestCompletion`; `engine/flower-contract.ts#flowerHarvestReady`, `#flowerCutWindowAllows`; `engine/flower-quality.ts#flowerHarvestGrade`; `engine/flower-enterprise.ts#flowerEnterpriseBudget`, `#flowerEnterpriseObservation`
  - `engine/infrastructure-assets.ts#flowerCoolerCapacityGate`, `#flowerCoolingGate`, `#flowerCoolerLoadBunches`, `#FLOWER_COOLER_CAPITAL_CENTS`; `tools/registry/storage.ts#holdFlowers`
  - `engine/machinery-system.ts#createMachinerySystem`, `#applyCalibrationConsequences`, `#runScheduledMaintenance`, `#applyMachineLayUp`, `#applyMachineColdExposure`, `#applyMachineOdometer`, `#workOrderFuelBurnL`
  - `tools/registry/machinery-repair.ts#repairToolEntries`, `#repair_machine`; `tools/registry/machinery-auction.ts#auctionToolEntries`; `tools/registry/machinery-logistics.ts#lay_up_machine`, `#unlay_machine`, `#draw_machine_from_layup`, `#calibrateToolEntry`
  - `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`, `#isAgentAdmitted`; `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`, `#fallbackArgKeysFor`
  - `engine/observe.ts` / `engine/observe-views.ts` flowerCutting and flowerEnterprise views; `engine/observe-alerts.ts#flowerCoolerAlerts`
  - `runner/dispatcher.ts:1361–1362` (`normalizeToolArgKeys`, `validateToolArgs`), `:1620` (`assertStateInvariants`); `engine/ledger.ts#postLedgerEntry`, `#hasLedgerOnceKey`; `engine/scoring.ts:780–783`
  - `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#mowerCutQualityLossPct`; `engine/transaction-friction.ts#appraisalResaleCents`

## Probes

None. No fixed-seed dispatcher probe was authorized, so all dynamic/dispatcher paths are reported as not re-probed. In particular: `buy_machine`, `harvest_field` settlement, `activate_work_order`, `hold_flowers`, `repair_machine`, `lay_up_machine`, auction settlement and `runTick` are traced statically only.

## Key re-derived results (source arithmetic)

- Catalog: single `flower_cutter`, scope `[cut_flowers, sunflower_flowers]`, 7-day lead, 55 hp, 2.4 m, 2.5 ac/h (committed-artifact + source-verified).
- Used NAV: 850,000 × 0.58 × (1 − 0.40 − 0.10) × 0.75 = 184,875c versus 450,000c paid (FC-USED-NAV).
- Flower cut: 12 h/ac (cut_flowers) / 8 h/ac (sunflower_flowers) posted through `postFlowerCutLabour`; cut window/cycle rechecked at completion; grade stored on the lot and consumed by sale settlement.
- No combine fallback: `machineCapabilityVerdict` refuses non-flower-scoped headers and requires a bound flower-scoped cutter for `isFlowerCropId` harvests.

## Limits

- Source inspection proves registration, wiring and arithmetic; it cannot prove a seeded dispatcher path succeeds or that a 365-day run reaches terminal state without harness faults.
- Economic conclusions are arithmetic on published catalog/engine constants. Flower price/cut-window provenance is `estimate`/`low`; no profitability floor or paired wage-vs-revenue seed was measured.
- The historical report in this folder was read as a lead only; every current finding was re-derived from present source. "Resolved" items were confirmed in current source, not assumed from the prior report or prompt note.

## Findings summary

Critical 0 · High 1 (FC-H1) · Medium 3 (FC-USED-NAV, FC-M1, FC-M2) · Low 2 (FC-OBS-FLOWER, FC-CAL-FLOWER). Overall verdict **Partially functional**; technical support partially functional, economic viability not established.

Back to the [pack index](README.md).
