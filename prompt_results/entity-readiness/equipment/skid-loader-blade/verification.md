# Verification - skid loader blade

Source-only audit; runtime **not re-probed**. No test suite, check chain,
dispatcher probe or live provider was run, per the batch rules.

## Fixed inputs

| Item | Value |
| --- | --- |
| Seed | `audit-slb-2` (framing only; no run) |
| Ruleset | `standard` |
| Opening scenario | default opening (40-acre lease, 5,000,000c operating line, barn/machine shed) |
| Horizon | 365 days |

## Method

Read the relevant non-test `lat.md/` documents plus root `README.md` and
`CHANGELOG.md`; then re-derived status from current source: catalog row ->
`TOOL_REGISTRY` entry -> availability -> handler -> engine mutation ->
scheduler/Night -> observation -> ledger/NAV -> invariants. Claims are labelled
source-verified / committed-artifact / runtime-probed / historical; none is
runtime-probed.

## Files and symbols read

- `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#MachineSchema`, `#EQUIPMENT_OPERATIONS`
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`
- `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#weatherWearMultiplier`, `#applyMachineWear`, `#machineGrounded`, `#machineHoursUntilService`, `#repairQuoteCents`, `#coldStartFailureRisk`, `#defaultFuelCapacityL`, `#machineFuelBurnL`, `#resaleValueAtCondition`, `#realisticResaleValueCents`, `#machineSaleQuoteCents`, `#auctionSettlement`, `#auctionRealisedGrossCents`, `#withRecomputedResale`, `#machineLaidUpForYear`
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#applyMachineOdometer`, `#applyMachineLayUp`
- `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`
- `src/farmbench/engine/application-constraints.ts#constructAttachmentGate`, `#ATTACHMENT_CONSTRUCT_SUITABILITY`
- `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`, `#CONSTRUCT_CONDITION_GAIN_PCT`
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`; `src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding`
- `src/farmbench/tools/registry/machinery.ts#get_machinery_status`, `#buy_machine`, `#lease_machine`, `#sell_machine`, `#loaderFuelStamp`, `#duplicateEquipmentAcquisition`
- `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; `machinery-auction.ts#auctionToolEntries`; `machinery-logistics.ts#lay_up_machine`; `structures.ts#sell_structure`
- `src/farmbench/engine/observe-views.ts#projectInfrastructureView`, `#projectAssetWatch`
- `src/farmbench/engine/scoring.ts#collectRawSums`, `#assembleNav`, `#computeNav`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts`

## Limitations

No runtime execution; economics are source-derived arithmetic; 365-day
repeatability is unverified.
