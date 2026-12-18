# Verification — The TMR mixer wagon (`tmr_mixer`)

## What was verified

Every material claim in this pack is labelled with one evidence class: **source-verified** (read from current `src/`), **committed-artifact** (a checked-in catalog/reference file), **runtime-probed** (an executed run), or **historical** (a prior audit or changelog statement). The pack is a source-only audit: no `bun test`, no check chain, no live model provider and no fixed-seed dispatcher probe were run. Consequently nothing here claims that a dispatcher path succeeds at runtime.

## Probes

None. The operator explicitly forbade tests and the fixed-seed dispatcher probe; all dynamic behaviour is marked **not re-probed**. The seed `tmr-audit-2026-001`, ruleset `realism_v1`, opening scenario and 365-day/2-year horizon in the README are recorded provenance only — they were not executed.

## Design corpus read (docs first)

Non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), with emphasis on `machinery-labor.md`, `catalog-loaders.md`, `catalog-domains.md`, `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `finance.md`, `state-model.md`, `invariants.md`, `scheduler.md`, `season-workflows.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md` and `tools.md`; plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.

## Source inspected (with the symbol-level anchors)

- `catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`, `#MachineSchema`; `catalog/data/equipment.json#tmr_mixer`.
- `engine/equipment-acquisition.ts#buyMachine`, `#machineTierAllowedFor`, `#leaseMachineCostCents`, `#sellMachine`.
- `engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#terrainFuelUplift`, `#COLD_WEAR_MULTIPLIER`, `#machineWorkRateFactor`, `#machineGrounded`, `#GROUNDED_CONDITION`, `#machineFuelBurnL`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#breakdownHazard`, `#machineBreakdownProbability`, `#repairDowntimeDays`, `#repairPartsDelayDays`, `#repairQuoteCents`, `#machineRepairQuote`, `#checkMachineConfigure`, `#resaleValueAtCondition`, `#realisticResaleValueCents`, `#withRecomputedResale`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#dieselQuoteCentsPerL`, `#deliveredFuelPriceCentsPerL`, `#fuelBurnAgainstReserve`, `#lowFuelReserveObservation`, `#FUEL_TANK_RESERVE_L`, `#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#USED_MACHINE_CONDITION`, `#USED_MACHINE_SALE_HAIRCUT_PCT`, `#COLD_*`.
- `engine/fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L`, `#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate`; `engine/storage-logistics.ts#storageCapacityAvailable`; `engine/transaction-friction.ts#appraisalResaleCents`.
- `engine/machinery-system.ts#createMachinerySystem`, `#applyMachineOdometer`, `#runScheduledMaintenance`, `#applyMachineLayUp`, `#applyMachineColdExposure`, `#repossessExpiredLeases`, `#applyCalibrationConsequences`, `#MACHINE_LAY_UP_COST_CENTS`, `#MACHINE_LAY_UP_NOTICE`.
- `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#CALIBRATION_WORKER_HOURS`, `#tmrCalibrationDebitPct`.
- `engine/dairy-operations.ts#dailyMilkKg`, `#dairyTankTick`, `#milkOutletBlock`, `#deriveMilkComponents`, `#bulkTankOccupancyLitres`; `engine/livestock-tick-helpers.ts` (1.1 top-dress); `engine/livestock-husbandry.ts` (`evaluateRation` consumption).
- `engine/observe.ts#buildObservation` (`tmrMixing`), `engine/active-domains.ts#activeDomains`, `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`.
- `engine/tick.ts#runTick`, `engine/systems.ts`, `engine/ledger.ts#postLedgerEntry`/`#hasLedgerOnceKey`/`#postOnceKeyedLedgerEntry`/`#accountBalanceCents`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants`.
- `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`, `#TOOL_BY_NAME`; `tools/registry-types.ts#normalizeToolArgKeys`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- `tools/registry/machinery.ts#machineryToolEntries` (`buy_machine`, `sell_machine`, `lease_machine`, `catalogFuelStamp`), `tools/registry/inputs.ts#inputsToolEntries` (`mix_tmr`, `TMR_*_SPEC`, `TMR_DEFAULT_TANK_CAPACITY_L`), `tools/registry/machinery-logistics.ts#refuelToolEntry`, `#calibrateToolEntry`, `#layUpToolEntry`, `tools/registry/machinery-repair.ts#repairToolEntries`, `tools/registry/machinery-auction.ts#auctionToolEntries`, `tools/registry/scheduler.ts#start_work_order`/`#activate_work_order`, `tools/registry-work-orders.ts#createOperationWorkOrder`, `tools/livestock/registry-livestock.ts` (ration feeding).
- `runner/dispatcher.ts#invokeToolCore` (post-invoke invariants, validation/normalization), `runner/tool-validation.ts#validateToolArgs`.

Prior report files in the target folder were read as historical leads only and overwritten; they did not establish current status.

## Resolved-since-prior-audit verification

| Prior item | Current evidence | Verdict |
|---|---|---|
| TMR-COLD-CAP (no annual exposure cap) | `machinery-system.ts#applyMachineColdExposure` line 2643 skips when `coldExposureCount >= MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP (6)` | Resolved |
| COMMON-06 (`recommendationId` absent) | `input-schema-fallbacks.ts#fallbackArgKeysFor` admits it; `registry-types.ts` normalizes `recommendation_id` | Resolved |
| COMMON-08 (silent Night lay-up) | `layUpToolEntry` is provider-visible with explicit codes and one 8,500¢ ledger line | Resolved |
| "Invariants only at effect/tick boundaries" | `dispatcher.ts#invokeToolCore` line 1620 asserts invariants on post-invoke state | Resolved |
| F-EQ-02 (odometer realism-only) | `applyMachineOdometer` runs in the unconditional per-phase pass (`machinery-system.ts` line 671) | Resolved |
| "No calibration seam" | `CALIBRATION_KINDS` includes `tmr_mixer`; `tmrCalibrationDebitPct` persisted and consumed by the ration evaluator | Resolved |

## Limits

Source inspection proves registration, wiring and arithmetic; it cannot prove that a seeded dispatcher path succeeds. Economic conclusions are arithmetic on published catalog and engine constants, not a profitable seed. The refuel dead-end (TMR-TANK-FUEL) is established from code paths (`refuelToolEntry` guard + `mix_tmr` tank stamp), not from an executed mix sequence.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, constants, gates, ledger/scoring/invariants wiring |
| committed-artifact | `equipment.json#tmr_mixer` prices/lead/tank and other checked-in catalog values |
| runtime-probed | nothing in this pack |
| historical | earlier audit IDs and prompt notes (resolved list, prior TMR-F01 lead) |

Back to the [README index](README.md).
