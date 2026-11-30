# Verification record — Baler + hay equipment

This re-run re-derived every material claim by direct reads of current `src/` and `lat.md/`. It did **not** execute a fixed-seed dispatcher probe, `bun test`, the full check chain or a live model provider. Runtime success is therefore **not claimed** for any stage.

## Evidence classes used

| Class | Use in this audit |
|---|---|
| source-verified | Every engine/tool/catalog-loader claim, traced to a named symbol and read directly. |
| committed-artifact | Catalog data values and dated `lat.md/` design docs; not proof of today's behaviour. |
| runtime-probed | **None** — no dispatcher probe was authorised or run. |
| historical | Earlier audit reports and prompt resource-scope notes; used only to locate prior claims, never to establish status. |

## Symbols opened or searched in this re-run

- `catalog/equipment.ts#EQUIPMENT_OPERATIONS,#parseEquipmentCatalog`; `catalog/data/equipment.json` (all eight entity rows + starting fleet).
- `engine/equipment-acquisition.ts#machineTierAllowedFor,#buyMachine,#sellMachine,#leaseMachineCostCents`.
- `engine/machinery.ts#applyMachineWear,#weatherWearMultiplier,#machineWorkRateFactor,#machineGrounded,#GROUNDED_CONDITION,#checkMachineConfigure,#machineHoursUntilService,#breakdownHazard,#repairQuoteCents,#repairDowntimeDays,#resaleValueAtCondition,#auctionRealisedGrossCents,#auctionSettlement,#coldStartFailureRisk,#machineColdExposureLossPct,#machineFuelBurnL,#dieselQuoteCentsPerL,#MACHINE_FACTORY_OPTIONS`.
- `engine/machinery-system.ts#createMachinerySystem,#applyCalibrationConsequences,#regimeFuelUplift,#deepTillFuelUpliftPct,#runScheduledMaintenance,#applyMachineLayUp (private),#applyMachineColdExposure,#completeReadyRepairs,#MACHINE_LAY_UP_COST_CENTS`.
- `engine/calibration.ts#CALIBRATION_KINDS,#CALIBRATION_INTERVAL_DAYS,#planterSeedErrorPct,#sprayerOverapplyPct,#overlapWastePct,#balerCalibrationLossPct,#cultivatorDepthFuelUpliftPct,#calibrationOverdue,#THERMOSTAT_LAPSE_CAPACITY_FACTOR (dairy)`.
- Domain loops: `dairy-operations.ts#dailyMilkKg,#dairyTankTick,#tankDumpNotice,#bulkTankCoolerCapacityCPerTick`; `livestock-tick.ts`; `crop-operations.ts#applyFieldOperationCompletion,#applySprayWorkOrderCore,#tillPassQuality`; `crop-completion.ts#applyCropWorkOrderCompletion`; `agronomy-spray-efficacy.ts#sprayEfficacyForField`; `forage.ts#applyForageWorkOrderCompletion,#advanceForageNight,#forageBaleQualityFactor`; `storage-logistics.ts#storageCapacityAvailable`.
- Tool surface: `tools/registry.ts#TOOL_REGISTRY,#providerVisibleTools,#exportToolSchemas,#availableToolsForState`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/dispatcher.ts#invokeTool`; `tools/registry/machinery.ts#machineryToolEntries` (buy/status); `tools/registry/machinery-logistics.ts#calibrateToolEntry,#layUpToolEntry`; `tools/registry/machinery-repair.ts#repairToolEntries`; `tools/registry/machinery-auction.ts#auctionToolEntries`; `tools/registry/animal-care.ts#get_dairy_status`.
- Settlement: `engine/tick.ts#runTick`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants`, `engine/state/invariants-extra.ts#assertTillageSystem`.
- Docs: `lat.md/machinery-labor.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, plus `README.md`/`CHANGELOG.md`.

## Verification results

- Catalog identity: `baler_hay_equipment` resolves once: baler T1, `bale_straw` + `bale_forage`, 3,500,000/1,837,500/78,750 c, 7-day lead, 75 hp, 1.5 m (`equipment.json:385-410`). **source-verified + committed-artifact.**
- Overall verdict `Partially functional` follows from 7 re-verified open finding(s) and the resolved list in `findings-and-fixes.md`. **source-verified.**
- No dispatcher path was executed; every 'Executed' row describes the code path that would run, not an observed run. **not re-probed.**
- Published reference-year profitability flags were not re-measured. **committed-artifact.**

## Explicit non-claims

- No claim that a fixed-seed 365-day run reached terminal state with this entity.
- No claim of entity-level profitability from a single seed or the reference margin.
- No source, test, config, `lat.md`, prompt or golden/reference artifact was modified by this audit.

## Renewal verification

Renewed 2026-11-30. Exact source reads used for this trace (no live model provider, no `bun test`, no full check chain, no fixed-seed dispatcher run):

- `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER:141, #travelSpeedKphFor:664, #dieselQuoteCentsPerL:1153, #COLD_START_UPSET_PCT:1307, #AUCTION_RELIST_COST_CENTS:1438, #duplicateEquipmentAcquisition:601, equipmentCatalog workingWidthM:678`
- `src/farmbench/engine/machinery-system.ts:555/#applyMachineOdometer:1601, #MACHINE_LAY_UP_COST_CENTS:1596, #applyCalibrationConsequences, #applyCombineLoss, #layUpCoverActive`
- `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine:1117 (NO_COVERED_STORAGE/SHED_FAILED)`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:877/904 (buy_machine recommendationId)`
- `src/farmbench/runner/dispatcher.ts:1580 -> src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` (baling settlement authority)
- Resolved-symbol check: `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion settles wood-hay and straw-bedding graded inventory`
- Resolved-symbol check: `src/farmbench/engine/machinery.ts#auctionSettlement / #AUCTION_RELIST_COST_CENTS:1438`

No runtime provider or full season suite was run; all open findings above are source-verified symbol/behavior claims, not runtime-probed outcomes.
