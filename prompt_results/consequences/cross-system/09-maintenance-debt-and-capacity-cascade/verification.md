# Verification

Source-first verification of `prompts/consequences/cross-system/09-maintenance-debt-and-capacity-cascade.md` against the current tree at commit `412ab859d65ce51726a7d079937577f6f7ede4d6` (2026-12-28).

## What was and was not run

- Read: every non-test Markdown file directly under `lat.md/` (including `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `machinery-labor.md`, `scheduler.md`, `finance.md`, `finance-night.md`, `scoring.md`, `state-model.md`, `persistence.md`, `simulation.md`, `invariants.md`, `engine-support.md`), root `README.md`, `CHANGELOG.md`, and the relevant current source files listed below.
- Ran: no tests, no lint, no typecheck, no `lat check`, no full checks, no live providers.
- Runtime probes: **not performed**. No fixed-seed public-dispatcher probe was authorized for this prompt, so no `runtime-probed` claim exists.
- Prior `prompt_results/` reports were consulted as historical leads only.

## Exact source anchors verified

| Anchor | File present | Symbol present | Exported | Live caller |
|---|---|---|---|---|
| `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` | yes | yes | yes | `machineHoursUntilService`, `runScheduledMaintenance` |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | yes | `machinery-system`, `shop`, registry |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | yes | `createMachinerySystem` |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | yes | `createMachinerySystem` |
| `src/farmbench/engine/machinery.ts#rollBreakdown` | yes | yes | yes | `createMachinerySystem` |
| `src/farmbench/engine/machinery.ts#repairMachine` | yes | yes | yes | `repair_machine`, `completeRepairJob`, `runScheduledMaintenance` |
| `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | yes | `machineGrounded`, `machineWorkRateFactor` |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | yes | `machine-system`, `capacity`, `observe-views`, `machine-capability` |
| `src/farmbench/engine/machinery.ts#machineWorkRateFactor` | yes | yes | yes | `observe-views` |
| `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM` | yes | yes | yes | `machineServiceOverdue`, registry, shop |
| `src/farmbench/engine/machinery.ts#machineServiceOverdue` | yes | yes | yes | `runScheduledMaintenance`, `schedule_maintenance` |
| `src/farmbench/engine/machinery.ts#implementFoulingPct` | yes | yes | yes | `createMachinerySystem` |
| `src/farmbench/engine/machinery.ts#foulingWearUpliftPct` | yes | yes | yes | `createMachinerySystem` |
| `src/farmbench/engine/machinery.ts#repairPartsDelayDays` | yes | yes | yes | `repairDowntimeDays` |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes | yes | `machineRepairQuote`, `openRepairJob` |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | yes | `dealerRepairQuoteCents`, `repair_machine`, `openRepairJob` |
| `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` | yes | yes | yes | `machineRepairQuote`, `machineMaintenanceCostCents`, `emergency-response`, `quote` |
| `src/farmbench/engine/machinery.ts#repairValueGainCents` | yes | yes | yes | `machineRepairQuote`, `repair_machine` |
| `src/farmbench/engine/machinery.ts#repairNetNavCents` | yes | yes | yes | `machineRepairQuote`, `repair_machine` |
| `src/farmbench/engine/machinery.ts#machineRepairQuote` | yes | yes | yes | `repair_machine`, `createMachinerySystem` |
| `src/farmbench/engine/machinery.ts#pausedWorkOrderIdsForMachine` | yes | yes | yes | `repair_machine` |
| `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L` | yes | yes | yes | `fuelBurnAgainstReserve`, `lowFuelReserveObservation`, `applyFuelReserveNotices` |
| `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` | yes | yes | yes | `createMachinerySystem` |
| `src/farmbench/engine/machinery.ts#coldStartFailureRisk` | yes | yes | yes | `createMachinerySystem`, `applyMachineColdExposure` |
| `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` | yes | yes | yes | `applyMachineColdExposure` |
| `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` | yes | yes | yes | `sell_machine`, `get_machinery_status` |
| `src/farmbench/engine/machinery.ts#auctionSettlement` | yes | yes | yes | `sell_machine`, auction tools, dryer |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | yes | `createStandardSystems` |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | no | internal to `createMachinerySystem` (F10) |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | no | internal to `createMachinerySystem` (F10) |
| `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` | yes | yes | no | internal to `createMachinerySystem` |
| `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` | yes | yes | no | internal to `createMachinerySystem` |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | no | internal to `createMachinerySystem` |
| `src/farmbench/engine/shop.ts#orderParts` | yes | yes | yes | `manage_shop action=order` |
| `src/farmbench/engine/shop.ts#openRepairJob` | yes | yes | yes | `manage_shop action=open` |
| `src/farmbench/engine/shop.ts#completeRepairJob` | yes | yes | yes | `manage_shop action=complete` |
| `src/farmbench/engine/shop.ts#maintenanceDue` | yes | yes | yes | `manage_shop action=due` |
| `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES` | yes | yes | yes | fallback in `capacityResourcesForState` |
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | yes | yes | yes | `runScheduler`, `createSchedulerSystem`, `capacityTruthView` |
| `src/farmbench/engine/scheduler/capacity.ts#availableSlotsFor` | yes | yes | yes | `runScheduler`, `governingConstraintForWorkOrder` |
| `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` | yes | yes | yes | `createSchedulerSystem`, `capacityTruthView` |
| `src/farmbench/engine/scheduler/capacity.ts#fatigueCapacityMultiplier` | yes | yes | yes | `capacityResourcesForState` |
| `src/farmbench/engine/scheduler/capacity.ts#truckDoubleBookingRefusal` | yes | yes | yes | `machineCapabilityVerdict` |
| `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` | yes | yes | yes | `createStandardSystems` |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | yes | `createSchedulerSystem` |
| `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` | yes | yes | yes | `runScheduler` |
| `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` | yes | yes | yes | `advanceWorkOrder` |
| `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | yes | yes | yes | `runScheduler` resume, scheduler tools |
| `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder` | yes | yes | yes | `autoResumeDecision` |
| `src/farmbench/engine/scheduler/carry-over.ts#isPastAutoCancelThreshold` | yes | yes | yes | night carry-over, `autoResumeDecision`, `automation` |
| `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` | yes | yes | yes | `obligations-night.ts#upkeepReserveNight` |
| `src/farmbench/engine/finance-upkeep.ts#UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP` | yes | yes | yes | `upkeepDeferredAccrualAnnualCapCents` |
| `src/farmbench/engine/finance-upkeep.ts#upkeepDeferredAccrualAnnualCapCents` | yes | yes | yes | `applyUpkeepDeferredAccrual`, `observe.ts` |
| `src/farmbench/engine/upkeep.ts#postUpkeepTimeWeightedAccrual` | yes | yes | yes | `obligations-night.ts#upkeepReserveNight` |
| `src/farmbench/engine/finance.ts#customWorkCompletionKey` | yes | yes | yes | `recordCustomWorkSale`, `finance` tool |
| `src/farmbench/engine/finance.ts#isCustomWorkSettled` | yes | yes | yes | `recordCustomWorkSale`, `finance` tool |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | many |
| `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry` | yes | yes | yes | `repair_machine`, others |
| `src/farmbench/engine/ledger.ts#repairLedgerOnceKey` | yes | yes | yes | `repair_machine` |
| `src/farmbench/engine/ledger.ts#assertLedgerBalanced` | yes | yes | yes | invariant gate |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | scoring/reporting |
| `src/farmbench/engine/scoring.ts#forcedLiquidationNav` | yes | yes | yes | `scoreFarmRun`, terminal settlement |
| `src/farmbench/engine/lender.ts#lienSaleGuard` | yes | yes | yes | `sell_machine`, auction, markets, structures |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | provider loop |
| `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | yes | yes | yes | observe-views, foundation |
| `src/farmbench/engine/facade.ts#stateHash` | yes | yes | yes | snapshot write / manifests |
| `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` | yes | yes | yes | snapshot commit |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | dispatcher |
| `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS` | yes | yes | yes | `callerAttestationIgnoredArgs` |
| `src/farmbench/runner/tool-validation.ts#callerAttestationIgnoredArgs` | yes | yes | yes | tool validation |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | runner |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | registry |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | `installRegisteredToolNames`, schemas |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | runner |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | yes | `machineryToolEntries` |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/tools/registry/shop.ts#shopToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |

## `lat.md` documentation read

Read in full: `agent-memory.md`, `api-barrels.md`, `architecture.md`, `catalog-domains.md`, `catalog-loaders.md`, `catalog.md`, `cli-and-operations.md`, `cli-commands.md`, `community-welfare.md`, `compliance-trade.md`, `core-primitives.md`, `crop-operations.md`, `crops.md`, `design-decisions.md`, `engine-support.md`, `enterprise-economics.md`, `environmental-systems.md`, `error-model.md`, `events-markets.md`, `finance-night.md`, `finance.md`, `flowers.md`, `glossary.md`, `information-programs.md`, `invariants.md`, `land-water.md`, `lat.md`, `livestock-systems.md`, `livestock.md`, `machinery-labor.md`, `marketing-channels.md`, `nutrient-herd-detail.md`, `operator-dashboard.md`, `persistence-formats.md`, `persistence.md`, `precision-agronomy.md`, `provenance-integrity.md`, `providers.md`, `public-api.md`, `runner-internals.md`, `runner-scripts.md`, `scheduler.md`, `scoring.md`, `scripts-and-tooling.md`, `season-workflows.md`, `simulation.md`, `spatial-internals.md`, `spatial-realism.md`, `state-model.md`, `state-seams.md`, `testing.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `validity-evidence.md`, `validity.md`, `weather.md`, `web-client.md`; plus root `README.md` and `CHANGELOG.md`.

Documented claims that current source contradicts or narrows (all handled as findings):

1. `lat.md` / `finance-night.md` describe a flat, bounded upkeep accrual; `postUpkeepTimeWeightedAccrual` adds an uncapped, unkeyed second posting every Night (F1).
2. `lat.md/media` describe deferred upkeep debt lowering asset value (`assetDebtHaircutPct`); only `observe.ts` publishes it — no NAV/resale consumer (F7).
3. `lat.md/` describes the shop as quoting from the resale basis; `openRepairJob` quotes on `fullConditionValueCents` while `repair_machine` quotes on `realisticResaleValueCents` (F8).
4. `lat.md` describes a parts-delay repair path; the shop `open` refuses missing parts, so the only live delay is the dealer repair path (F6).
5. The prompt asks for a `realism_v1`-gated upkeep observer; current source does not inspect `runConfig`/ruleset in `upkeepReserveNight` or `applyUpkeepDeferredAccrual`.

## Replay and year-boundary assertions (source-derived)

| Assertion | Source basis | Status |
|---|---|---|
| Repair cash posts once per `(machineId, jobId)` | `repairLedgerOnceKey` + `hasLedgerOnceKey` + `REPAIR_ALREADY_PENDING` | holds |
| Shop `complete` twice is refused | `ALREADY_CONTAINED` guard in `completeRepairJob` | holds |
| Flat accrual once per `(year, day, phase)` | `upkeepDeferredAccrualTickKey` marker in `programsState.funds` | holds |
| Flat accrual cumulative bounded by `53 × weekly` | `upkeepDeferredAccrualAnnualCapCents`; cap key is a non-shrinking high-water mark | holds at a constant load; the cap scales with the caller's debt points (F2) |
| Time-weighted accrual posts once per tick | none — no marker, no once-key | **fails (F1)** |
| Year-boundary debt clock persists | `deferredFromDay` has no year index; `max(0, day - fromDay)` resets | **fails (F3)** |
| Snapshot write dedupes identical `(run_id, tick, state_hash)` | `writeSnapshotImpl` SELECT before INSERT; row hashes re-verified on read | holds |
| State hash covers changed machinery/ledger | `stateHash = canonicalHash(state)`; `canonicalStringify` is key-order independent | holds |
| Year rollover does not reset condition/hours/odometer/repair jobs/capacity loss | machine fields and `readyTick` persist; `capacityResourcesForState` recomputes from state; `machineLaidUpForYear` is year-specific | holds |
| `computeNav`, `autoResumeDecision`, `assertStateInvariants` read the same persisted state after rollover | all pure readers of `FarmState` | holds |

## Authorized probe evidence

None. The prompt authorizes a "minimal fixed-seed public-dispatcher probe" only if explicitly authorized; this run was not authorized, so no probe was executed and no probe hashes are recorded. Everything above is source-derived.

## Explicit non-re-probed statement

- Runtime behaviour (exact hashes, tick closure, capacity slot counts at a specific seed, 365/730-day terminal states) was **not** re-probed.
- No test, lint, typecheck, `lat check`, full check or live provider was run.
- Committed tests referenced (e.g. `tests/unit/upkeep-accrual-cap.test.ts`, `tests/unit/engine/upkeep.test.ts`) are cited as committed-artifact context only; they were not re-executed.
