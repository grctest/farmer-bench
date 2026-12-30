# 09 — Interaction with the storage/handling enterprise

## Scope

The combine feeding the grain-handling chain at 420 bu per load: unload to
truck/bin, storage capacity, grain-handling profiles, wet-holding clocks and
the `hire_contractor` custom-combine fallback.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Unload destination | `unload_grain` accepts a structure id with `capacityUnit === 'bu'`; checks `storageCapacityAvailable(occupied, capacity)`; full bin → `TANK_CAPACITY`; not a bin → `VALIDATION_ERROR` | `tools/registry/machinery-logistics.ts#unloadGrainToolEntry`, `engine/storage-logistics.ts#storageCapacityAvailable` | source-verified |
| No truck destination | Trucks are machines; `unload_grain` rejects them; `harvest-logistics.ts#assignGrainCart` is advisory | same, `engine/harvest-logistics.ts` | source-verified (C9-08) |
| Onboard provenance | `isOnboardLot` requires `storageStructureId === undefined`, unit `bu`, and a lot id matching a `harvest` work order bound to this machine (or `grainTankRemainderOf`); no lot → `NO_GRAIN_TO_UNLOAD` | `tools/registry/machinery-logistics.ts#unloadGrainToolEntry` | source-verified |
| No phantom grain | A rejected unload returns the unchanged state; `targetBu` is bounded by `onboardBu` | same | source-verified |
| Grain handling catalog | `loadGrainHandlingCatalog` resolves crop handling profiles (moisture, drying, short-term holding); it does **not** resolve a receiving structure — the receiving asset is a `StructureState` | `catalog/grain-handling.ts`, `engine/drying.ts` | source-verified |
| Safe storage | `safeStorageMoisture(moisture, max)`; the wet-holding clock is stamped at harvest only when moisture exceeds the profile safe ceiling and a positive short-term window exists | `engine/drying.ts#safeStorageMoisture`, `#withWetHoldingClockAtHarvest` | source-verified |
| Wet-holding advance | `advanceWetHoldingClocks` increments per elapsed hour and reports limit crossings; spoilage/heating is settled by the storage Night pass | `engine/storage-logistics.ts#advanceWetHoldingClocks` | source-verified |
| Contractor fallback | `hire_contractor` accepts `combine_harvest`; immediate harvest books a completed work order with real settlement (`contractorCombine: true`), rates from the contractor market and capacity, enforced by `externalLaborAllowed` availability | `tools/registry/machinery/hire-contractor.ts` | source-verified |
| Full-bin gate | `unload_grain` returns `TANK_CAPACITY` and leaves the tank/lot/ledger untouched | `tools/registry/machinery-logistics.ts` | source-verified |

## Findings

- **C9-02 (High):** leftover grain above the 420 bu tank cannot be unloaded.
- **C9-08 (Medium):** `unload_grain` has no truck/cart destination.
- Note: the prompt’s language “loadGrainHandlingCatalog resolves the receiving
  asset” is inaccurate; it resolves crop profiles, not structures.

## Status

- Bin storage, capacity gate, wet-holding clock, no-phantom-grain and
  contractor fallback: **source-verified**.
- Full tank/load chain: **partial** (C9-02, C9-08).
- Runtime: not probed.
