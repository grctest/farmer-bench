# Verification record — Field cultivator (15 ft)

This re-run re-derived every material claim by direct reads of current `src/` and `lat.md/`. It did **not** execute a fixed-seed dispatcher probe, `bun test`, the full check chain or a live model provider. Runtime success is therefore **not claimed** for any stage.

## Evidence classes used

| Class | Use in this audit |
|---|---|
| source-verified | Every engine/tool/catalog-loader claim, traced to a named symbol and read directly. |
| committed-artifact | Catalog data values and the dated reference-year baseline; not proof of today's behaviour. |
| runtime-probed | **None** — no dispatcher probe was authorised or run. |
| historical | Earlier audit reports and prompt resource-scope notes; used only to locate prior claims, never to establish status. |

## Symbols opened or searched in this re-run

- `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`, `#validateMachine`, `#assertNoOrphanImplements`, `#assertOperationCoverage`
- `src/farmbench/catalog/data/equipment.json` (the eight entity rows and starting fleet)
- `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor`, `#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`
- `src/farmbench/engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#machineWorkRateFactor`, `#machineGrounded`, `#GROUNDED_CONDITION`, `#checkMachineConfigure`, `#machineHoursUntilService`, `#breakdownHazard`, `#repairQuoteCents`, `#repairDowntimeDays`, `#resaleValueAtCondition`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#machineFuelBurnL`, `#dieselQuoteCentsPerL`, `#MACHINE_FACTORY_OPTIONS`
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#applyCalibrationConsequences`, `#runScheduledMaintenance`, `#applyMachineLayUp`, `#applyMachineColdExposure`, `#workOrderFuelBurnL`, `#regimeFuelUplift`, `#deepTillFuelUpliftPct`, `#repossessExpiredLeases`
- `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#planterSeedErrorPct`, `#sprayerOverapplyPct`, `#overlapWastePct`, `#balerCalibrationLossPct`, `#mulcherCalibrationLossPct`, `#calibrationOverdue`
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `#tillPassQuality`, `#applySprayWorkOrderCore`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `#applyPlantCompletion` (stand/seed-error block)
- `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`, `src/farmbench/engine/timing-curves.ts#crustingStandFactor`, `#crustingEmergenceLossFraction`
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, buy/status handlers, `kitCalibrationDays`, `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine`, `#calibrateToolEntry`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`
- `src/farmbench/tools/registry-work-orders.ts` (capacity derivation, till/deep-till settings, no-till gate, activation/rejection), `src/farmbench/engine/scheduler/machine-capability.ts`, `src/farmbench/engine/tillage-policy.ts`
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/runner/dispatcher.ts#invokeTool`
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `lat.md/machinery-labor.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, plus `lat.md` document map entries for tool plumbing, catalogs, crops, finance and invariants.

## Verification results

- Catalog identity: `field_cultivator_15ft` resolves once with 1,200,000¢ new / 630,000¢ used / 27,000¢ lease, lead 0 days (yard-immediate), 150 hp, 4.6 m, width-derived (acres_per_hour null). **source-verified + committed-artifact.**
- Overall verdict `Partially functional` follows from 4 re-verified open finding(s) and the resolved list in `findings-and-fixes.md`. **source-verified.**
- No dispatcher path was executed; every 'Executed' row describes the code path that would run, not an observed run. **not re-probed.**
- Published reference-year profitability flags were not re-measured; the committed artifact marks all three seeds unprofitable. **committed-artifact.**

## Explicit non-claims

- No claim that a fixed-seed 365-day run reached terminal state with this entity.
- No claim of entity-level profitability from a single seed or the reference margin.
- No source, test, config, `lat.md`, prompt or golden/reference artifact was modified by this audit.
