# Verification — loaders and attachments

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree.
**No runtime probe, test, lint, typecheck, `lat check`, full check or provider was run.**
Runtime behaviour is explicitly **not re-probed**.

## Run identity

`seed=1`, `standard`, default opening scenario, observability `full`, livestock detail
`herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day
horizon (730 for infrastructure persistence), `realism_v1` zoned field access declared.
Repeat seeds `2`/`3` planned, not executed.

## Evidence classes

- `source-verified` — every claim in this report (rg/sed reads of current `src/` and
  `lat.md/**`).
- `committed-artifact` — `src/farmbench/catalog/data/equipment.json` rows and the
  read-only source tests listed below.
- `historical` — prior `prompt_results/` (only origin of the “unexported symbol” items).
- `runtime-probed` — **none**.

## Source symbol anchors

Legend: *decl* = declaration only; *local* = live caller inside its own module;
*exported-live* = exported and called from another module.

| Anchor | File present | Symbol present | Exported | Live callers | Class |
|---|---|---|---|---|---|
| `catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | yes | yes | source-verified |
| `catalog/equipment.ts#MachineSchema` | yes | yes | yes | yes | source-verified |
| `catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | yes | yes | source-verified |
| `catalog/equipment.ts#suitableConstructTasks` | yes | yes (schema field) | n/a (property) | read by catalog parse | source-verified |
| `engine/scenario.ts#buildStartingState` | yes | yes | yes | yes | source-verified |
| `tools/registry/machinery-configure.ts#configureMachineToolEntry` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#checkMachineConfigure` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#headerCoversCrop` | yes | yes | yes | yes | source-verified |
| `engine/application-constraints.ts#headerCompatibilityForCrop` | yes | yes | yes | yes | source-verified |
| `tools/registry-work-orders.ts#createOperationWorkOrder` | yes | yes | yes | yes | source-verified |
| `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` | yes | yes | yes | yes | source-verified |
| `engine/scheduler/work-orders.ts#advanceWorkOrder` | yes | yes | yes | yes | source-verified |
| `engine/scheduler/work-orders.ts#completeWorkOrder` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#applyMachineWear` | yes | yes | yes | yes (`machinery-system`, `inputs`, livestock) | source-verified |
| `engine/machinery.ts#weatherWearMultiplier` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#breakdownHazard` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#machineGrounded` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#machineWorkRateFactor` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#machineHoursUntilService` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#machineServiceOverdue` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#machineFuelBurnL` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#fuelBurnAgainstReserve` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#FUEL_TANK_RESERVE_L` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#coldStartFailureRisk` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#machineColdExposureLossPct` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#machineryNeglectUpliftPct` | yes | yes | yes | **decl only (0 callers)** | source-verified (dead) |
| `engine/machinery-system.ts#createMachinerySystem` | yes | yes | yes | yes | source-verified |
| `engine/machinery-system.ts#workingMachineId` | yes | yes | no (local fn) | yes (11 in-module) | source-verified |
| `engine/machinery-system.ts#applyMachineOdometer` | yes | yes | no (local fn) | yes (in-module) | source-verified |
| `engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | no (local fn) | yes (in-module) | source-verified |
| `engine/machinery-system.ts#applyMachineLayUp` | yes | yes | no (local fn) | yes (in-module) | source-verified |
| `engine/machinery-system.ts#rollMachineFireIgnition` | yes | yes | no (local fn) | yes (in-module) | source-verified |
| `engine/machinery-system.ts#settleMachineSpills` | yes | yes | no (local fn) | yes (in-module) | source-verified |
| `engine/infrastructure-assets.ts#applyStructureConstruction` | yes | yes | yes | yes (`crop-operations`) | source-verified |
| `engine/infrastructure-assets.ts#applyInfrastructureConstruction` | yes | yes | yes | yes (`infrastructure` tool only) | source-verified |
| `engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` | yes | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT` | yes | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#inspectInfrastructureAsset` | yes | yes | yes | yes (`infrastructure` tool) | source-verified |
| `engine/infrastructure-assets.ts#repairInfrastructureAsset` | yes | yes | yes | yes (`infrastructure` tool) | source-verified |
| `engine/infrastructure-assets.ts#failedInfrastructureCount` | yes | yes | yes | yes (housing, scoring) | source-verified |
| `engine/infrastructure-assets.ts#infrastructureBlocksField` | yes | yes | yes | yes (scheduler) | source-verified |
| `engine/infrastructure-assets.ts#advanceInfrastructureNight` | yes | yes | yes | yes (automation) | source-verified |
| `engine/infrastructure-assets.ts#applyStructureWeatherDamage` | yes | yes | yes | yes (events) | source-verified |
| `engine/infrastructure-assets.ts#applyMachineStormDamage` | yes | yes | yes | yes (events) | source-verified |
| `engine/infrastructure-assets.ts#applyFloodAssetExposure` | yes | yes | yes | yes (events) | source-verified |
| `engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | yes | yes (scheduler, custom jobs, coop) | source-verified |
| `engine/soil-grading.ts#compactionUplift` | yes | yes | yes | yes (planting physics) | source-verified |
| `tools/registry/infrastructure.ts#infrastructureToolEntries` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#repairMachine` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#repairQuoteCents` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#repairPartsDelayDays` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#repairDowntimeDays` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#machineSaleQuoteCents` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#auctionSettlement` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#recordMachineSpill` | yes | yes | yes | yes | source-verified |
| `engine/machinery.ts#cleanMachineSpill` | yes | yes | yes | yes | source-verified |
| `engine/shop.ts#orderParts` | yes | yes | yes | yes (`registry/shop.ts`) | source-verified |
| `engine/shop.ts#openRepairJob` | yes | yes | yes | yes (`registry/shop.ts`) | source-verified |
| `engine/shop.ts#completeRepairJob` | yes | yes | yes | yes (`registry/shop.ts`) | source-verified |
| `engine/shop.ts#quoteCustomHireReplacement` | yes | yes | yes | yes (`work-orders`) | source-verified |
| `engine/scheduler/work-orders.ts#customHireWindowAvailable` | yes | yes | yes | yes | source-verified |
| `tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | yes | yes | source-verified |
| `engine/labor.ts#fatigueGainForHours` | yes | yes | yes | yes | source-verified |
| `engine/labor.ts#workerAvailable` | yes | yes | yes | yes | source-verified |
| `engine/labor.ts#settleWorkerPay` | yes | yes | yes | yes | source-verified |
| `engine/labor.ts#ownerLaborCostCents` | yes | yes | yes | yes | source-verified |
| `engine/labor.ts#loaderOperatorSafetyGate` | yes | yes | yes | yes (capability gate only) | source-verified |
| `engine/compliance.ts#recordViolation` | yes | yes | yes | yes | source-verified |
| `engine/observe.ts#buildObservation` | yes | yes | yes | yes | source-verified |
| `engine/tick.ts#runTick` | yes | yes | yes | yes | source-verified |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | yes | source-verified |
| `engine/scoring.ts#computeNav` | yes | yes | yes | yes | source-verified |
| `engine/scoring.ts#forcedLiquidationNav` | yes | yes | yes | yes | source-verified |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | yes | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | yes | source-verified |
| `engine/application-constraints.ts#constructAttachmentGate` | yes | yes | yes | yes (`machinery.ts`, capability) | source-verified |
| `engine/application-constraints.ts#loaderOverloadWearUpliftPct` | yes | yes | yes | yes (`machinery.ts`, capability) | source-verified |
| `engine/application-constraints.ts#loaderTipHazardPct` | yes | yes | yes | yes (capability data only) | source-verified |
| `engine/scheduler/work-orders.ts#customHireWindowAvailable` | yes | yes | yes | yes | source-verified |

## Zero-caller / dead-symbol checks (source-verified)

| Symbol | Occurrences in `src/` (non-test) | Conclusion |
|---|---|---|
| `loaderHazardFires` | 1 (declaration) | No live roll; tip/rollover never fires (F-03) |
| `recordLoaderViolation` | 1 | No live loader violation writer (F-03) |
| `loaderLiabilityCents` | 1 | No live liability pricing (F-03) |
| `LOADER_INCIDENT_FATIGUE_GAIN` | 1 | No incident fatigue application (F-03) |
| `LOADER_INCIDENT_INJURY_DAYS` | 1 | No injury booking (F-03) |
| `loaderReturnToService` | 1 | No recovery gate use (F-03) |
| `machineryNeglectUpliftPct` | 1 | Dead duplicate of live `machineryNeglectUpliftWithLedger` (F-09) |
| `spreadToFieldIds` | 3 (interface, signature, function use) | No caller passes it → no adjacent-field spread (F-08) |
| `loader_operation` | 2 (constant + capability check) | Not in `CERT_EXAM_IDS`/`SAFETY_CERTIFICATIONS` → uncertifiable (F-02) |

## Catalog / opening checks (committed-artifact)

- `equipment.json` rows for `skid_loader`, `skid_loader_bucket`, `skid_loader_blade`,
  `skid_loader_forks` all have `kind: "loader"`, `capabilities: ["construct"]`,
  `mount: "self_propelled"`, `lead_time_days: 0`; only `skid_loader` has
  `fuel_capacity_l: 70` and `fuel_l_per_hour: 5`.
- `starting_fleet` has 10 entries; none of the four loader ids appears. Confirmed by
  parsing `equipment.json` → no approach to a loader without acquisition.

## Replay / idempotency / year-boundary assertions (source-verified, not executed)

- **Once-keys present:** `machine-fire-loss:${fireEventId}`,
  `machine-fire-cleanup:${fireEventId}`, `spill-contain:${machineId}:${onsetTick}`,
  `spill-cleanup:${machineId}:${onsetTick}`, `repairCompletionKey(machineId, tick, gain)`.
- **Per-event stamps present:** `InfrastructureAssetState.lastStormDamageEventId`,
  `lastFloodDamageEventId`; `StructureState` `stormDamagePct`; constructs
  `lastConstructWorkOrderId` + `constructYearIndex`.
- **Missing stamp:** `applyMachineStormDamage` has no per-event idempotency field (F-10).
- **Year boundary:** `clock.ts` `advancePhase` returns `{yearIndex: +1, day: 1}` with no
  reset of machinery or infrastructure state; `machineLaidUpForYear` intentionally
  expires prior-year lay-up eligibility.
- **Construct year cap:** `constructYearIndex` prevents a second condition gain in the
  same crop year; second construct order still consumes loader resources (F-11).
- **Not executed:** no fixed-seed tick replay was run.

## Non-re-probed statement (explicit)

- Runtime was **not re-probed** in this pass. No seed-1/2/3 dispatcher run, no day-365 or
  day-730 tick replay, no fixed-seed probe, no tests, no lint, no typecheck, no
  `lat check`, no full checks and no provider were invoked.
- Every technical conclusion above is `source-verified` against the current tree.
- The economic result (`Partially functional` expected but not signed off) remains
  **not verified** pending an authorized fixed-seed public-dispatcher probe.

## Source files cited

- `src/farmbench/catalog/equipment.ts`, `src/farmbench/catalog/data/equipment.json`
- `src/farmbench/engine/scenario.ts`
- `src/farmbench/tools/registry/machinery-configure.ts`
- `src/farmbench/engine/machinery.ts`
- `src/farmbench/engine/machinery-system.ts`
- `src/farmbench/engine/application-constraints.ts`
- `src/farmbench/engine/scheduler/machine-capability.ts`
- `src/farmbench/engine/scheduler/work-orders.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/infrastructure-assets.ts`
- `src/farmbench/engine/infrastructure-service.ts`
- `src/farmbench/engine/soil-grading.ts`
- `src/farmbench/engine/tile-drainage.ts`
- `src/farmbench/engine/events.ts`
- `src/farmbench/engine/emergency-response.ts`
- `src/farmbench/engine/automation.ts`
- `src/farmbench/engine/clock.ts`
- `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/shop.ts`, `src/farmbench/engine/labor.ts`,
  `src/farmbench/engine/compliance.ts`, `src/farmbench/engine/workforce.ts`,
  `src/farmbench/engine/safety.ts`
- `src/farmbench/tools/registry-work-orders.ts`, `src/farmbench/tools/registry/infrastructure.ts`,
  `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`,
  `src/farmbench/tools/registry/machinery-repair.ts`, `src/farmbench/tools/registry/shop.ts`,
  `src/farmbench/tools/registry/scheduler.ts`
- `src/farmbench/core/ids.ts`

## lat.md references read

All non-test Markdown files directly under `lat.md/` were enumerated; the loader-relevant
sections read in full: `lat.md/machinery-labor.md`, `lat.md/land-water.md`,
`lat.md/scheduler.md`, `lat.md/catalog-loaders.md`, `lat.md/catalog-domains.md`,
`lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`,
`lat.md/state-model.md`, `lat.md/scoring.md`, `lat.md/compliance-trade.md`,
`lat.md/crop-operations.md`, `lat.md/environmental-systems.md`, `lat.md/weather.md`.

