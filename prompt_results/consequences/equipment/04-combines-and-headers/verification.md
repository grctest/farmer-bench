# Verification

Static, source-derived verification on 2026-12-28 against the current `src/` and
`lat.md/` tree. **No runtime probe, test, lint, typecheck, `lat check`, full check or
provider run was executed** (none authorized by the prompt).

## Explicit non-re-probed statement

The prompt's default run identity (seed 1, `standard` ruleset, canonical opening,
`full` observability, `herd` detail, `baseline` perturbation, `standard` difficulty,
`pragmatist` stance, 365 days; repeat seeds 2/3; 730 days for stored-lot/year memory;
`realism_v1` for zoned harvest) was recorded for the report but **not executed**.
Consequently no runtime claim below is labelled `runtime-probed`; all economic numbers
are source-derived formulas and bounds.

## Source symbol anchors (all resolved)

Every `src/farmbench/...#Symbol` anchor cited by the prompt resolves in the current tree.
Classes: `E` = exported, `I` = module-internal helper (called from the same module).

| Anchor | File | Symbol | Export | Live caller (source-verified) |
|---|---|---|---|---|
| `catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | E | catalog schema/loader |
| `catalog/equipment.ts#MachineSchema` | yes | yes | E | `parseEquipmentCatalog` |
| `catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | E | `loadEquipmentCatalog` |
| `engine/scenario.ts#buildStartingState` | yes | yes | E | run opening |
| `tools/registry/machinery-configure.ts#configureMachineToolEntry` | yes | yes | E | `machineryToolEntries` |
| `engine/machinery.ts#checkMachineConfigure` | yes | yes | E | configure handler, activation binding |
| `engine/machinery.ts#headerCoversCrop` | yes | yes | E | configure + capability gate |
| `engine/machinery.ts#COMBINE_SETTING_WINDOWS` | yes | yes | E | `combineRotorLossPct` / `crackedGrainDockPct` |
| `engine/machinery.ts#combineRotorLossPct` | yes | yes | E | `applyCombineLoss` (Night fallback) |
| `engine/machinery.ts#crackedGrainDockPct` | yes | yes | E | `applyCombineLoss` (Night fallback) |
| `engine/application-constraints.ts#headerCompatibilityForCrop` | yes | yes | E | `createHarvestWorkOrder`, `createZonedHarvestWorkOrder` |
| `engine/harvest.ts#headerMismatchAtOrder` | yes | yes | E | `createHarvestWorkOrder` |
| `engine/harvest.ts#headerMismatchOutcome` | yes | yes | E | `harvestToInventory` |
| `engine/harvest.ts#HEADER_MISMATCH_LOSS_PCT` | yes | yes | E | `headerMismatchOutcome` |
| `engine/harvest.ts#HEADER_MISMATCH_DOCKAGE_RATE` | yes | yes | E | `headerMismatchOutcome` |
| `engine/crop-completion-harvest.ts#applyHarvestCompletion` | yes | yes | E | `applyCropWorkOrderCompletion` |
| `engine/harvest.ts#combineLossFromSettings` | yes | yes | E | `applyHarvestCompletion` |
| `engine/harvest.ts#hasCombineLossApplied` | yes | yes | E | `applyCombineLoss` guard |
| `engine/harvest.ts#harvestToInventory` | yes | yes | E | `applyHarvestCompletion`, zoned path |
| `engine/harvest.ts#rockIngestionOutcome` | yes | yes | E | `applyHarvestCompletion`, zoned path |
| `engine/harvest.ts#applyHarvestDowntime` | yes | yes | E | `applyHarvestCompletion`, zoned path |
| `engine/harvest.ts#ROCK_INGESTION_DAMAGE_CENTS` | yes | yes | E | `rockIngestionOutcome` |
| `engine/harvest.ts#ROCK_INGESTION_DOWNTIME_DAYS` | yes | yes | E | `rockIngestionOutcome` |
| `engine/harvest.ts#foragePriceFactor` | yes | yes | E | `harvestToInventory` |
| `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | yes | yes | E | harvest completion/moisture |
| `engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` | yes | yes | E | `applyHarvestCompletion` |
| `tools/registry/machinery-logistics.ts#unloadGrainToolEntry` | yes | yes | E | logistics entry set |
| `engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | E | unload_grain, BIN_FULL, storage intake |
| `engine/storage-logistics.ts#storedQuantityInStructure` | yes | yes | E | unload_grain, BIN_FULL |
| `engine/machinery-system.ts#createMachinerySystem` | yes | yes | E | standard systems |
| `engine/machinery-system.ts#workingHeaderMachineId` | yes | yes | I | `createMachinerySystem` |
| `engine/machinery-system.ts#applyCombineLoss` | yes | yes | I | `createMachinerySystem` |
| `engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes | I | `createMachinerySystem` |
| `engine/machinery.ts#applyMachineWear` | yes | yes | E | machinery Night loop |
| `engine/machinery.ts#breakdownHazard` | yes | yes | E | machinery Night loop |
| `engine/machinery.ts#machineGrounded` | yes | yes | E | wear loop, capability gate |
| `engine/machinery.ts#machineWorkRateFactor` | yes | yes | E | scheduler/readouts |
| `engine/machinery.ts#machineHoursUntilService` | yes | yes | E | capability gate, status |
| `engine/machinery.ts#machineServiceOverdue` | yes | yes | E | capability gate |
| `engine/machinery.ts#machineFuelBurnL` | yes | yes | E | fuel draw |
| `engine/machinery.ts#fuelBurnAgainstReserve` | yes | yes | E | fuel draw |
| `engine/machinery.ts#coldStartFailureRisk` | yes | yes | E | cold exposure |
| `engine/machinery.ts#machineColdExposureLossPct` | yes | yes | E | cold exposure |
| `engine/calibration.ts#calibrationOverdue` | yes | yes | E | fuel uplift, combine loss, death of debits |
| `engine/calibration.ts#UNCALIBRATED_COMBINE_FUEL_UPLIFT_PCT` | yes | yes | E | `calibrationFuelUpliftPct` |
| `engine/calibration.ts#calibrationFuelUpliftPct` | yes | yes | E | `regimeFuelUplift` |
| `engine/soil-grading.ts#stoneBruiseDockagePct` | yes | yes | E | stone dockage |
| `engine/soil-grading.ts#stoneDamageProbability` | yes | yes | E | `postHarvestLedger` |
| `engine/soil-grading.ts#isStoneSensitiveCrop` | yes | yes | E | `postHarvestLedger`, harvest completion |
| `engine/crop-completion-harvest.ts#postHarvestLedger` | yes | yes | I | `applyHarvestCompletion` |
| `engine/machinery.ts#repairMachine` | yes | yes | E | repair tool, shop completion |
| `engine/machinery.ts#repairQuoteCents` | yes | yes | E | `machineRepairQuote` |
| `engine/machinery.ts#repairPartsDelayDays` | yes | yes | E | `repairDowntimeDays` |
| `engine/machinery.ts#repairDowntimeDays` | yes | yes | E | `machineRepairQuote` |
| `engine/machinery.ts#machineSaleQuoteCents` | yes | yes | E | `sell_machine`, status |
| `engine/machinery.ts#auctionSettlement` | yes | yes | E | `sell_machine`, auction |
| `engine/shop.ts#orderParts` | yes | yes | E | `manage_shop` |
| `engine/shop.ts#openRepairJob` | yes | yes | E | `manage_shop` |
| `engine/shop.ts#completeRepairJob` | yes | yes | E | `manage_shop` |
| `tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | E | `machineryToolEntries` |
| `engine/scheduler/index.ts#createSchedulerSystem` | yes | yes | E | standard systems |
| `engine/scheduler/carry-over.ts#autoResumeDecision` | yes | yes | E | scheduler carry-over |
| `engine/drying.ts#effectiveGradeForLot` | yes | yes | E | lot settlement/outlets |
| `engine/drying.ts#mycotoxinRiskIndex` | yes | yes | E | co-storage/grading |
| `engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | E | sale outlets |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | E | settlements |
| `engine/scoring.ts#computeNav` | yes | yes | E | scoring/reports |
| `engine/scoring.ts#forcedLiquidationNav` | yes | yes | E | scoring |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | E | run scoring |
| `engine/machinery.ts#headerBreakageHazard` | yes | yes | E | machinery Night loop |
| `engine/machinery.ts#isHeaderMachine` | yes | yes | E | machinery Night loop |
| `engine/machinery.ts#recordMachineSpill` | yes | yes | E | breakdown path |
| `engine/machinery.ts#cleanMachineSpill` | yes | yes | E | spill settlement |
| `engine/machinery.ts#machineSpillCleanupQuoteCents` | yes | yes | E | spill settlement |
| `engine/machinery-system.ts#rollMachineFireIgnition` | yes | yes | I | `createMachinerySystem` |
| `engine/machinery-system.ts#settleMachineFireLoss` | yes | yes | I | `createMachinerySystem` |
| `engine/machinery-system.ts#settleMachineSpills` | yes | yes | I | `createMachinerySystem` |

### Previously flagged anchor export notes

- `postHarvestLedger` and `rollMachineFireIgnition` are exported `false` **by design**;
  both are live internal helpers. This resolves the prior audit's export-status findings
  (see `findings-and-fixes.md` "Resolved since prior audit").
- The remaining internal helpers (`workingHeaderMachineId`, `applyCombineLoss`,
  `applyCalibrationConsequences`, `settleMachineFireLoss`, `settleMachineSpills`) are
  likewise called inside `createMachinerySystem`.

## Source files cited (all present)

`src/farmbench/catalog/equipment.ts`, `catalog/data/equipment.json`,
`engine/application-constraints.ts`, `engine/calibration.ts`,
`engine/crop-completion-harvest.ts`, `engine/drying.ts`,
`engine/harvest-moisture.ts`, `engine/harvest.ts`, `engine/ledger.ts`,
`engine/machinery-system.ts`, `engine/machinery.ts`, `engine/market-sale-paths.ts`,
`engine/scenario.ts`, `engine/scheduler/carry-over.ts`, `engine/scheduler/index.ts`,
`engine/scheduler/machine-capability.ts`, `engine/scoring.ts`, `engine/shop.ts`,
`engine/soil-grading.ts`, `engine/storage-logistics.ts`,
`tools/registry/machinery-configure.ts`, `tools/registry/machinery-logistics.ts`,
`tools/registry/machinery-repair.ts`, `tools/registry/machinery.ts`,
`tools/registry-work-order-harvest.ts`, `tools/registry-work-orders.ts`,
`engine/state/foundation-seams.ts`, `engine/state/land-state.ts`,
`engine/observe-alerts.ts`, `engine/emergency-response.ts`.

## lat.md references consulted

Read directly under `lat.md/` (non-test, excluding `.cache`): `machinery-labor.md`,
`crop-operations.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`,
`catalog-domains.md`, `catalog-loaders.md`, `scheduler.md`, `scoring.md`, `finance.md`,
`marketing-channels.md`, `environmental-systems.md`, `events-markets.md`,
`state-model.md`, `state-seams.md`, `invariants.md`, `architecture.md`, `simulation.md`,
`weather.md`, `core-primitives.md`, `glossary.md`, `catalog.md`, `provenance-integrity.md`,
`validity.md`, `design-decisions.md`, plus root `README.md` and `CHANGELOG.md`.
`plans/`, `deferred/` and prior prompt text were not used as current truth.

## Replay / year-boundary assertions (source-derived, not run)

- Replay: `combineLossApplied` + `hasCombineLossApplied` close the duplicate combine-loss
  path; deterministic lot ids (`L-<orderId>`, `-STRAW`, `-REMAINDER`); fire loss and
  cleanup use per-fire once-keys (`machine-fire-loss:<event>`, `machineFireCleanupOnceKey`);
  spill contain/cleanup use `spill-contain:<machineId>:<onsetTick>` and
  `spill-cleanup:<machineId>:<onsetTick>`; leak uses `postFuelTankLeakCostOnce`;
  `repair_machine` refuses a second claim while `outOfService && readyTick > tick`.
- Year boundary: no reset of condition, engineHours, calibration days, combine settings,
  rock trap, spill, lot grade/moisture/wet-holding or ledger debt in `src/`; calibration
  and lease ordinals use `dayOrdinal` so they span years. Lay-up is intentionally
  year-scoped (`layUpThroughYearIndex`).
- `BIN_FULL` returns state with the stand intact and the order requeued; no lot minted and
  no ledger posting on the blocked attempt.

## Committed-artifact test references (inspected, not executed)

- `tests/unit/entity-readiness/equipment-combine-class7.test.ts`
- `tests/unit/entity-readiness/equipment-combine-class9.test.ts`
- `tests/unit/entity-readiness/equipment-grain-header-20ft.test.ts`
- `tests/unit/entity-readiness/equipment-corn-header-8row.test.ts`
- `tests/unit/engine/enh-combine-unload.test.ts`
- `tests/unit/engine/machinery-09-gaps.test.ts`
- `tests/unit/engine/machinery-configuration-uptime.test.ts`
- `tests/unit/engine/nav-resale-basis.test.ts`
- `tests/unit/w2-harvest.test.ts`
- `tests/unit/engine/crop-protection-harvest-settlement.test.ts`
- `tests/unit/engine/crop-protection-harvest-mistakes.test.ts`

**Coverage gap:** no committed test exercises `headerBreakageHazard`, the Night
`rollMachineFireIgnition`/`settleMachineFireLoss` path, or `settleMachineSpills`
(only `rockIngestionOutcome` unit coverage in `crop-protection-harvest-settlement.test.ts`
and the fixture-driven `w2-harvest.test.ts`).

## Summary

- Prompt anchors checked: all resolved.
- Missing anchors: 0.
- Internal-only anchors: 7 (listed above).
- Tests / lint / typecheck / `lat check` / runtime probes run: **none**.
