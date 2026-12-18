# Verification — `potato_harvester_2row`

## Evidence classes used

Every material claim is labelled with one evidence class, exactly as the prompt requires:

| Class | Used in this pack for |
|---|---|
| **source-verified** | Registry entries, handlers, engine mutations, constants, gates, arithmetic and call graphs read from current `src/`. |
| **committed-artifact** | The single catalog row in `src/farmbench/catalog/data/equipment.json` and the potato crop row in `catalog/data/crops/potato.json` (checked-in data, dated). |
| **runtime-probed** | Nothing. No dispatcher probe was performed. |
| **historical** | Finding IDs and hints carried over from the prior report at this path and from the prompt's "post-remediation" notes. |

Source-first rule observed: findings were formed from current source/docs before consulting the prior report; the prior report was read only after/parallel to source confirmation and used solely to preserve IDs and locate probes. Committed artifacts are treated as dated evidence, not proof of today's runtime behavior.

## What was verified

- **Registration/discovery:** one `potato_harvester_2row` row with the exact literals; `parseEquipmentCatalog` rejects duplicate IDs; `EQUIPMENT_OPERATIONS` exposes `harvest`; `machineryToolEntries` registers the machinery tools once; `TOOL_REGISTRY` asserts name uniqueness at construction; `providerVisibleTools()` filters `placeholder`/`agentSafe`; `exportToolSchemas()` publishes the provider surface.
- **Acquisition:** `buy_machine`/`lease_machine` read catalog truth, the 35-day lead, T2 credential gate, idempotency and non-forged machine IDs; `liftingWindowRefusal` exists but is mapped only to the beet lifter.
- **Binding/activation:** `machineCapabilityVerdict` root-crop branch, `headerCoversCrop`, `harvestImplementCoversCrop`, `checkMachineConfigure`, `resolveFleetBinding`, activation-time implement resolution; 150 hp tractor present in the opening fleet.
- **Wear/weather/rate/hazard/fuel/cold:** `applyMachineWear`, `weatherWearMultiplier`, `COLD_WEAR_MULTIPLIER`, `breakdownHazard`, `machineBreakdownProbability`, `machineWorkRateFactor`, `machineGrounded`, `machineFuelBurnL`, `machineHoursUntilService`, `repairQuoteCents`, `repairDowntimeDays`, resale/auction helpers, `coldStartFailureRisk`, `machineColdExposureLossPct` and the new annual exposure cap.
- **Crop/quality/settlement:** `potatoCureOutcome`, `potatoBlightQuality`, `harvestQualityOverlay` (stone/bruise/digger), `applyHarvestCompletion`, stone-ingestion condition loss, `cureForecast` in `buildObservation`, and the bushel-only BIN_FULL preflight.
- **Night/settlement/scoring:** `createMachinerySystem` night pass (odometer, maintenance, lay-up, cold exposure), `runScheduledMaintenance`, `postLedgerEntry`, `scoreFarmRun` machinery NAV fold, `assertStateInvariants` post-invoke in the dispatcher.
- **Schema fallbacks:** `fallbackArgKeysFor`, `TOOL_ARG_ALIASES`, `normalizeToolArgKeys`, `validationInputSchema`.

## Source and corpus inspected

Design intent: all non-test Markdown directly under `lat.md/` (searched in full; read in depth `machinery-labor.md`, `scheduler.md`, `crops.md`, `crop-operations.md`, `tool-plumbing.md`, `tool-catalog.md`, `tool-domains.md`, plus targeted reads of weather, land-water, finance, events-markets, scoring, invariants and state-seams), plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded from intent; `plans/` and `deferred/` were not used to establish current status.

Pack-specific current source inspected (symbols):

- `catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`, `#MachineSchema`; `catalog/data/equipment.json#potato_harvester_2row`, `#starting_fleet`, `#row_crop_tractor_150`; `catalog/data/crops/potato.json`.
- `tools/registry/machinery.ts#machineryToolEntries`, `#get_machinery_status`, `#buy_machine`, `#lease_machine`, `#sell_machine`, `#schedule_maintenance`, `#EQUIPMENT_LIFTING_CROP`, `#liftingWindowRefusal`, `#latePlantingWindowVerdict`, `#deliveredCalibrationDays`, `#kitCalibrationDays`.
- `tools/registry/machinery-configure.ts#configureMachineToolEntry`, `#resolveFleetBinding`; `tools/registry/machinery-repair.ts#repairToolEntries`; `tools/registry/machinery-logistics.ts#layUpToolEntry`, `#unLayUpToolEntry`, `#refuelToolEntry`; `tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`.
- `tools/registry-work-order-activation.ts` (crop-scope + configure gate); `tools/registry-work-orders.ts#createOperationWorkOrder` (published `acres_per_hour`); `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`; `tools/registry-types.ts#normalizeToolArgKeys`, `#TOOL_ARG_ALIASES`.
- `engine/equipment-acquisition.ts#buyMachine`, `#machineTierAllowedFor`, `#leaseMachineCostCents`, `#sellMachine`; `engine/machinery.ts` (all named symbols); `engine/machinery-system.ts#createMachinerySystem`, `#applyMachineOdometer`, `#applyMachineLayUp`, `#runScheduledMaintenance`, `#applyMachineColdExposure`, `#applyCalibrationConsequences`, `#applyCombineLoss`, `#isCatalogCombine`.
- `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`; `engine/crop-quality.ts#potatoCureOutcome`, `#potatoBlightQuality`, `#potatoFieldCureForecast`, `#harvestQualityOverlay`; `engine/crop-completion.ts#applyCropWorkOrderCompletion`; `engine/crop-completion-harvest.ts#applyHarvestCompletion` (BIN_FULL, stone damage); `engine/storage-logistics.ts#rootOccupancyCwt`, `#storageCapacityAvailable`; `engine/contractor-capacity.ts#CONTRACTOR_SERVICE_IDS`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, `#harvestImplementCoversCrop`; `engine/scheduler/index.ts` (condition-scaled dispatch); `engine/crop-operations.ts#machinePhysicsForOrder`.
- `engine/observe.ts#buildObservation`, `engine/observe-views.ts#cureForecast`; `engine/ledger.ts`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants`, `runner/dispatcher.ts#invokeToolCore`, `engine/transaction-friction.ts#appraisalResaleCents`.

## Probes

**None.** Per the operator constraint, the optional fixed-seed public-dispatcher probe was skipped and no test command was run. All dynamic paths are marked **not re-probed**. No `bun test`, no full check chain, no live model provider.

## Limits

- Source inspection proves registration, wiring, arithmetic, constants and call paths. It cannot prove that a seeded dispatcher path succeeds, that a batch rollback is exception-safe at runtime, or that a 365-day run reaches terminal state without harness faults.
- The economic conclusions are arithmetic on published catalog/engine constants (`appraisalResaleCents`, auction factors, fuel/lease prices); they establish a valuation distortion (PH-USED-NAV) and a lead-guard mismatch (PH-LIFT-WINDOW-GUARD), not a profitable or unprofitable seed.
- Stage 13 is therefore **Not verifiable**; technical support and economic viability are reported separately throughout.

## Prior-audit relationship

The prior report at this path is treated as **historical**. Of its four prior findings, PH-COLD-CAP is **resolved in current source** (annual cold-exposure cap), PH-CUSTOM-HIRE and PH-STORE-PREFLIGHT are **confirmed current** (with the custom-hire caveat documented), and PH-USED-NAV is **re-derived current**. Two new source findings were added (PH-LIFT-WINDOW-GUARD, PH-COMBINE-CALIB-STAMP). See the "Resolved since prior audit" subsection of [findings-and-fixes.md](findings-and-fixes.md).

Back to the [index](README.md).
