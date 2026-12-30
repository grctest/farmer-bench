# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller(s) |
|---|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | yes | `loadEquipmentCatalog`, catalog loading |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | yes | `OperationSchema`, `assertOperationCoverage` |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | yes | `buy_machine` |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes | `lease_machine` |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | yes | `configure_machine` |
| `src/farmbench/engine/machinery.ts#headerCoversCrop` | yes | yes | yes | `machineCapabilityVerdict`, work-order harvest |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | yes | `createMachinerySystem` |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | yes | `applyMachineWear`, the tick weather context |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | yes | `machineBreakdownProbability` |
| `src/farmbench/engine/machinery.ts#machineWorkRateFactor` | yes | yes | yes | scheduler capacity/progress |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | yes | `machineCapabilityVerdict`, scheduler, alerts |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | yes | work-order fuel burn |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | yes | `machineServiceOverdue`, `get_machinery_status` |
| `src/farmbench/engine/machinery.ts#machineServiceOverdue` | yes | yes | yes | `machineCapabilityVerdict`, `observe-alerts` |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes | yes | `repair_machine` |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | yes | `dealerRepairQuoteCents` |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes | `realisticResaleValueCents` |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes | `list_machine_auction` / `machinery-auction.ts` |
| `src/farmbench/engine/machinery.ts#coldStartFailureRisk` | yes | yes | yes | `machineCapabilityVerdict`, cold exposure |
| `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` | yes | yes | yes | `applyMachineColdExposure` |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | no (module-private) | `createMachinerySystem` |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | yes | `systems.ts` tick system |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | no | `createMachinerySystem` |
| `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes | no | `createMachinerySystem` |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | no | `createMachinerySystem` |
| `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | yes | calibration tool, buy/lease stamping |
| `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | yes | calibration failure checks |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | scheduler completion |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | yes | scheduler completion |
| `src/farmbench/engine/crop-quality.ts#sugarBeetQuality` | yes | yes | yes | harvest overlay, `get_field_status` |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | storage tool, harvest preflight |
| `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | provider schema export |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | `get_observation` |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | runner tick loop |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | every cash posting |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | final scoring |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | dispatcher, tick close |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes | `coldStartFailureRisk` |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | `createMachinerySystem` |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | no (registry entry) | `TOOL_REGISTRY` |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | `validateToolArgs` / schema export |
| `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | yes | yes | yes | `activate_work_order`, scheduler dispatch |
| `src/farmbench/engine/market-sale-paths.ts#contractSaleRefusal` | yes | yes | yes | settlement path |
| `src/farmbench/engine/timing-curves.ts#contractSaleMode` | yes | yes | yes | `contractSaleRefusal` |
| `src/farmbench/engine/timing-curves.ts#CONTRACT_SALE_STRICT_CROPS` | yes | yes | yes | `contractSaleMode` |
| `src/farmbench/engine/machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR` | yes | yes | yes | **zero callers** (BEET-06) |
| `src/farmbench/engine/machinery.ts#AUCTION_MIN_AGE_FACTOR` | yes | yes | yes | **zero callers** (BEET-06) |
| `src/farmbench/engine/machinery.ts#AUCTION_HOURS_SCALE` | yes | yes | yes | **zero callers** (BEET-06) |
| `src/farmbench/tools/registry/machinery-auction.ts#list_machine_auction` | yes | yes | no (registry entry) | `TOOL_REGISTRY` |

## Source files cited

- `src/farmbench/catalog/equipment.ts` — present
- `src/farmbench/catalog/data/equipment.json` — present
- `src/farmbench/catalog/data/crops/sugar_beet.json` — present
- `src/farmbench/catalog/crops.ts` — present
- `src/farmbench/core/calendar.ts` — present
- `src/farmbench/engine/calibration.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/equipment-acquisition.ts` — present
- `src/farmbench/engine/fuel-pricing.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/machinery-system.ts` — present
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/scheduler/capacity.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/scheduler/machine-capability.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/storage-logistics.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/timing-curves.ts` — present
- `src/farmbench/engine/transaction-friction.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/tools/harvest-gates.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry-work-order-activation.ts` — present
- `src/farmbench/tools/registry-work-order-harvest.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/community.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/machinery-auction.ts` — present
- `src/farmbench/tools/registry/machinery-configure.ts` — present
- `src/farmbench/tools/registry/machinery-logistics.ts` — present
- `src/farmbench/tools/registry/machinery-repair.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry/storage.ts` — present
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/crops.md#Crop quality and rotation memory` | yes |
| `lat.md/crops.md#Yield and harvest` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/crop-operations.md#Hauling and storage` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/tool-domains.md` | yes |

## Summary

- Anchors checked: 52
- Missing anchors: 0
- Zero-caller anchors: 3 (all auction depreciation literals — BEET-06)
- Unexported module-private anchors referenced by the prompt: 5 (`applyMachineLayUp`, `runScheduledMaintenance`, `applyCalibrationConsequences`, `applyMachineOdometer`, `lay_up_machine` registry entry) — these are internal wiring points, not public API, and all have live callers
- lat.md references unresolved: 0
- Runtime probes: 0 (no operator authorization; no `runtime-probed` claim made)

## Notes

- The sugar-beet harvest window resolves to run days 204–260 in the March-start crop year (`cropCalendarWindow` + `runDayFromCalendarDate`): Sep 20 = 185 + 19 = 204, Nov 15 = 246 + 14 = 260.
- The planting window is Mar 25–Apr 30 = run days 25–61; `FINAL_PLANTING_DAYS.sugar_beet = 130` is Jan-based (May 10 = run day 71).
