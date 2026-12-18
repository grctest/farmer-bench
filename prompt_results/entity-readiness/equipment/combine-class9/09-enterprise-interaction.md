# Stage 9 — Interaction with the storage/handling enterprise it serves

**Stage verdict: Fully functional**

Persona seed `combine-c9-audit`, ruleset `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| `unload_grain` moves 420-bu loads to a truck/bin | `machinery-logistics.ts#unloadGrainToolEntry` (613); `land-state.ts#grainTankBu` | source-verified | Confirmed |
| `storageCapacityAvailable` gates a full bin | `storage-logistics.ts#storageCapacityAvailable` (762); unload handler (687–701) | source-verified | Confirmed |
| `loadGrainHandlingCatalog` resolves receiving asset | `catalog/grain-handling.ts#loadGrainHandlingCatalog`, `catalog/loader.ts:269` | source-verified | Confirmed |
| `safeStorageMoisture` + wet-holding clocks start at harvest | `drying.ts#safeStorageMoisture` (409), `#clearWetClockIfDry`; `storage-logistics.ts#advanceWetHoldingClocks`; `crop-completion-harvest.ts` stamps holding | source-verified | Confirmed |
| `hire_contractor` is a genuine custom-combine fallback | `tools/registry/machinery/hire-contractor.ts#hire_contractor` (202); `contractor-capacity.ts#BASE_POOL_CREW_DAYS.combine_harvest = 24` | source-verified | Confirmed |
| Grain cannot appear from a combine job that never ran | `unload_grain` requires real `L-<harvest-order.id>` lots + lineage; `harvest.ts#harvestToInventory` is sole mint choke point | source-verified | Confirmed |

## Complete trace

- **Public tool / schema.** `unload_grain` (order 71.5), `store_grain`/`manage_storage` (`registry/storage.ts`), `hire_contractor` (machinery domain), `manage_harvest` (`harvest-logistics.ts`, advisory cart/crew seam), `get_storage_status` (`registry/observability.ts`/`storage.ts`).
- **Registration / availability.** Each single registration; `hire_contractor` additionally gated by the run's external-labor policy in `availableToolsForState` (disappears when external labor disabled); storage tools gated on inventory/structures.
- **Handler / engine mutation.** `unload_grain` checks bin free capacity via `storageCapacityAvailable`, then moves only lots whose id matches a real harvest order bound to that machine (or a `grainTankRemainderOf` descendant), splitting the boundary lot so tank and bin stay balanced. `storageCapacityAvailable` also gates direct store tools (`storage.ts:194, 211, 1282`). `harvestToInventory` stamps wet-holding/quality provenance; Night `advanceWetHoldingClocks` advances holding risk.
- **Scheduler / Night caller.** `market-system.ts#createMarketSystem` runs co-stored risk nightly; `storage-logistics.ts#advanceStoragePestsNight` / `drying.ts#applyCoStoredRiskIndexesNight` update persisted lot quality; `contractor-capacity.ts#applyContractorBookings` posts custom-hire bookings at Night.
- **Persisted state / invariants.** Inventory lot `.storageStructureId`, `.grainTankRemainderOf`, `.storedDay`, `.handlingClass`, wet-clock stamps; `MachineState.grainTankBu`; structures capacity; `assertStateInvariants` and inventory-total invariants.
- **Observation / alert.** `get_storage_status` publishes bin temperature source and intake rule (`storageIntakeRuleReadout`: `STORAGE_FULL`/`UNSAFE_STORAGE`); `get_action_capacity`/contractor market quote; `get_machinery_status` publishes contractor quotes for eight weeks. Grain-tank fill itself is not observed (C9-TANK-OBS).
- **Ledger / NAV.** Haul/elevator receipts post handling-fee debits and cash credits; custom-hire bookings post contractor expense; grain movement preserves graded lot value rather than minting it.
- **Rejection / rollback.** `TANK_CAPACITY`, `GRAIN_TANK_EMPTY`, `NO_GRAIN_TO_UNLOAD`, `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek`, `UNSAFE_STORAGE` — specific, non-destructive.

## Scope note

Trucks, bins and contractors are examined only where a combine action depends on them (capacity gate, grain tank, custom-hire fallback), per the prompt's scope guardrails. The custom-hire seam is capacity-bounded (`combine_harvest` base 24 crew-days, seeded 0.85–1.15, peak week 30) and cannot be conjured by a caller-supplied rate.

Back to the [pack index](README.md).
