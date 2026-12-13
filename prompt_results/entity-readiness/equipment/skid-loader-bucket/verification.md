# Verification - skid loader bucket

Source-only audit. No `bun test`, full check chain, dispatcher probe or live
provider was run, per the batch rules. Runtime behavior is **not re-probed**.

## Method

1. Read the design docs directly under `lat.md/` relevant to machinery, catalog
   domains, environmental systems, land/water, finance, scoring and tools, plus
   root `README.md` and `CHANGELOG.md`.
2. Re-derived status from current source, starting at the catalog row and the
   tool registry, then following handler -> engine mutation -> Night/scheduler
   -> observation -> ledger/NAV -> invariants.
3. Every material claim is labelled **source-verified**, **committed-artifact**,
   **runtime-probed** or **historical**. No claim here is runtime-probed.

## Fixed inputs

| Item | Value |
| --- | --- |
| Seed | `audit-slb-1` (framing only; no run) |
| Ruleset | `standard` |
| Opening scenario | default opening (40-acre lease, 5,000,000c operating line, opening fleet with barn/machine shed) |
| Horizon | 365 days |

## Files and symbols read

- `src/farmbench/catalog/data/equipment.json`
- `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#MachineSchema`, `#EQUIPMENT_OPERATIONS`, `#validateMachine`
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`
- `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#applyMachineWear`, `#weatherWearMultiplier`, `#machineGrounded`, `#GROUNDED_CONDITION`, `#USED_MACHINE_CONDITION`, `#machineHoursUntilService`, `#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM`, `#repairQuoteCents`, `#repairPartsDelayDays`, `#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`, `#COLD_WEAR_MULTIPLIER`, `#defaultFuelCapacityL`, `#machineFuelBurnL`, `#resaleValueAtCondition`, `#realisticResaleValueCents`, `#machineSaleQuoteCents`, `#auctionSettlement`, `#auctionRealisedGrossCents`, `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#AUCTION_RELIST_COST_CENTS`, `#withRecomputedResale`, `#machineLaidUpForYear`
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#applyMachineOdometer`, `#applyMachineLayUp`
- `src/farmbench/engine/scheduler/machine-capacity.ts#machineCapabilityVerdict`, `#harvestImplementCoversCrop`
- `src/farmbench/engine/application-constraints.ts#constructAttachmentGate`, `#loaderOverloadWearUpliftPct`, `#loaderTipHazardPct`, `#ATTACHMENT_CONSTRUCT_SUITABILITY`, `#CONSTRUCT_SUB_TASKS`
- `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`, `#CONSTRUCT_CONDITION_GAIN_PCT`
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`
- `src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding`
- `src/farmbench/tools/registry/machinery.ts#get_machinery_status`, `#buy_machine`, `#lease_machine`, `#sell_machine`, `#loaderFuelStamp`, `#duplicateEquipmentAcquisition`
- `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`
- `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`
- `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`
- `src/farmbench/tools/registry/structures.ts#sell_structure`, `#structureSaleGrossCents`
- `src/farmbench/engine/observe-views.ts#projectInfrastructureView`, `#projectAssetWatch`
- `src/farmbench/engine/scoring.ts#collectRawSums`, `#assembleNav`, `#computeNav`, `#FORCED_LIQUIDATION_HAIRCUTS`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/runner/dispatcher.ts` (invariant call site)

## Limitations

- No runtime execution: reachability and settlement are established only by
  source reading.
- Economics are source-derived arithmetic, not a season simulation.
- The 365-day repeatability claim is not verified.
