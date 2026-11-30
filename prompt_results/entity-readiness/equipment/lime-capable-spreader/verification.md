# Verification record — Lime-capable spreader

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

This re-run re-derived every material claim by direct reads of current `src/` and `lat.md/`. It did **not** execute a fixed-seed dispatcher probe, `bun test`, the full check chain or a live model provider. Runtime success is therefore **not claimed** for any stage.

## Evidence classes used

| Class | Use in this audit |
|---|---|
| source-verified | Every engine/tool/catalog-loader claim, traced to a named symbol and read directly. |
| source-derived | Deterministic arithmetic over current literals; proves impossibility, never runtime success. |
| committed-artifact | Catalog data values and dated reference-year baseline; not proof of today's behaviour. |
| runtime-probed | **None** — no dispatcher probe was authorised or run. |
| historical | Earlier audit reports and prompt resource-scope notes; used only to locate prior claims, never to establish status. |

## Symbols opened or searched in this re-run

- `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`, `src/farmbench/catalog/data/equipment.json`
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine` (`:53`), `#leaseMachineCostCents`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` buy/status handlers (`:614-830`, `:820-1264`, `:1690+`)
- `src/farmbench/tools/registry/machinery.ts` — `DUPLICATE_MACHINE`/`DUPLICATE_EQUIPMENT` (`:913-929`), `LEAD_TIME_EXCEEDS_HORIZON` (`:930-945`), recommendation validation (`:959-1005`), `catalogFuelStamp` (`:149-169`), used valuation (`:1127-1152`), configure alias (`:90-97`)
- `src/farmbench/engine/machinery.ts` — `weatherWearMultiplier` (`:152`), `machineHoursUntilService` (`:213`), `applyMachineWear` (`:232`), `breakdownHazard` (`:266`), `machineWorkRateFactor` (`:286`), `resaleValueAtCondition` (`:400`), `machineGrounded` (`:578`), `checkMachineConfigure` (`:701`), `headerCoversCrop` (`:797`), `repairPartsDelayDays` (`:810`), `repairDowntimeDays` (`:824`), `repairQuoteCents` (`:855`), `machineFuelBurnL` (`:1280`), `coldStartFailureRisk` (`:1307`), `machineColdExposureLossPct` (`:1331`), `auctionRealisedGrossCents` (`:1560`), `auctionSettlement` (`:1711`)
- `src/farmbench/engine/machinery-system.ts` — `createMachinerySystem` (`:218`), private `applyCalibrationConsequences` (`:972`), `coveredShedForNightLayUp` (`:1567`), private `applyMachineLayUp` (`:1582`), `MACHINE_LAY_UP_COST_CENTS` (`:1496`), private `runScheduledMaintenance` (`:1765`)
- `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (`:45`), `#CALIBRATION_INTERVAL_DAYS` (`:82`), `#mulcherCalibrationLossPct` (`:161`); `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine` (`:64-103`)
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/intercropping.ts#terminateIntercrop`, `src/farmbench/engine/timing-curves.ts#crustingStandFactor` (`:227`, no caller), `#crustingEmergenceLossFraction`, `src/farmbench/engine/crop-quality.ts#potatoBlightQuality` (`:93`), `src/farmbench/engine/application-constraints.ts#weedPassTimingOutcome` (`:875`), `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (`:371`)
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (rate `:757-767`, stone gate `:349-360`), `src/farmbench/tools/registry-work-order-activation.ts` (weed gates `:874-902`, fuel `:955-956`), `src/farmbench/tools/registry-work-order-lime.ts` (`:125-204`), `src/farmbench/engine/scheduler/machine-capability.ts` (crop scope `:415-419`, `:605-609`), `src/farmbench/engine/scheduler/index.ts` (condition factor `:958-961`)
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `src/farmbench/tools/input-schema-fallbacks.json` (`buy_machine` key set); `src/farmbench/runner/dispatcher.ts#invokeTool`, `#assertStateInvariants` (`:1579`)
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry` (`:141`), `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `lat.md/machinery-labor.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, plus `lat.md` document-map entries for tool plumbing, catalogs, crops, finance and invariants.

## Verification results

- Catalog identity: `lime_capable_spreader` resolves once with 2,400,000¢ new / 1,260,000¢ used / 54,000¢ lease, 7 days lead, 75 hp, 12.2 m, rate null (rate set by the lime tool), operations `fertilize`, scope [] (none published). **source-verified + committed-artifact.**
- Overall verdict `Partially functional` follows from 9 re-verified open finding(s) and the now-fixed list in `findings-and-fixes.md`. **source-verified.**
- No dispatcher path was executed; every 'Executed' row in the stage documents describes the code path that would run, not an observed run. **not re-probed.**
- Published reference-year profitability flags were not re-measured; no single seed or reference margin is used as entity-level proof. **committed-artifact / not re-probed.**
- COMMON-09, lead-window, crop-scope, kit and activation gates were re-opened and remain resolved; COMMON-03 is now documented in-source at `registry/machinery.ts:90-97`. **source-verified.**

## Explicit non-claims

- No claim that a fixed-seed 365-day run reached terminal state with this entity.
- No claim of entity-level profitability from a single seed or the reference margin.
- No source, test, config, `lat.md/`, prompt or golden/reference artifact was modified by this audit.

## Renewal verification

Renewed 2026-11-30. Exact source reads used for this trace (no live model provider, no `bun test`, no full check chain, no fixed-seed dispatcher run):

- `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER:141, #travelSpeedKphFor:664, #dieselQuoteCentsPerL:1153, #COLD_START_UPSET_PCT:1307, #AUCTION_RELIST_COST_CENTS:1438, #duplicateEquipmentAcquisition:601, equipmentCatalog workingWidthM:678`
- `src/farmbench/engine/machinery-system.ts:555/#applyMachineOdometer:1601, #MACHINE_LAY_UP_COST_CENTS:1596, #applyCalibrationConsequences, #applyCombineLoss, #layUpCoverActive`
- `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine:1117 (NO_COVERED_STORAGE/SHED_FAILED)`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:877/904 (buy_machine recommendationId)`
- `src/farmbench/runner/dispatcher.ts:1580 -> src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG / #LIME_PH_CEILING` (lime authorities)
- Resolved-symbol check: `src/farmbench/tools/registry-work-order-lime.ts#LIME_PH_CEILING (LIME_SPREADER_REQUIRED, expectedPhDelta and workingWidthM returned before spend)`

No runtime provider or full season suite was run; all open findings above are source-verified symbol/behavior claims, not runtime-probed outcomes.
