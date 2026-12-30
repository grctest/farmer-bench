# 09 — Interaction with storage/handling and the enterprise it serves

**Stage verdict: Fully functional (source-verified).** `unload_grain` moves real
onboard lots into bins under capacity, the grain-handling catalog resolves
profiles, the wet-holding clock starts at harvest and `hire_contractor`
`combine_harvest` is a genuine fallback with a real field effect.

## Evidence matrix

| Gate | Finding | Evidence | Class |
|---|---|---|---|
| Unload | `unload_grain` binds only lots whose id is `L-<harvestOrderId>` (or `grainTankRemainderOf`), caps at tank and bin, splits via `splitGrainLotForUnload`, decrements `grainTankBu`; refuses `GRAIN_TANK_EMPTY`, `NO_GRAIN_TO_UNLOAD`, `TANK_CAPACITY` | `tools/registry/machinery-logistics.ts#unloadGrainToolEntry`; `engine/machinery.ts#splitGrainLotForUnload` | source-verified |
| No phantom grain | lot must exist and be onboard; moved quantity derived from lot, not `grainTankBu` | same handler | source-verified |
| Bin capacity | `storageCapacityAvailable(used, capacity)`; full bin → `TANK_CAPACITY` with `availableBu` | `engine/storage-logistics.ts#storageCapacityAvailable` | source-verified |
| Handling catalog | `loadGrainHandlingCatalog` loads profiles; `safeStorageMoisture(moisture, max)` and `grainHandlingProfileForCrop` resolve corn/oilseed classes | `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog`; `engine/drying.ts#safeStorageMoisture` | source-verified |
| Wet-holding clock | `withWetHoldingClockAtHarvest(lot, …)` stamped in harvest completion for wet lots; `advanceWetHoldingClocks` runs Night in `market-system` | `engine/drying.ts#wetHoldingClockAtHarvest`, `#withWetHoldingClockAtHarvest`; `engine/crop-completion-harvest.ts` (~1689); `engine/storage-logistics.ts#advanceWetHoldingClocks`; `engine/market-system.ts` | source-verified |
| Contractor fallback | `hire_contractor service: combine_harvest` checks contractor capacity, field maturity, harvest window, header crop scope, settles real harvest via synthetic order; scheduler raises `hire_contractor can cover …` alert | `tools/registry/machinery/hire-contractor.ts`; `engine/scheduler/index.ts` | source-verified |
| Contractor combine loss | `contractorCombine` uses `isCombineHarvestCrop` so a matched contractor harvest also pays combine loss/base loss | `engine/crop-completion-harvest.ts` | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tools | `unload_grain`, `hire_contractor`, `get_storage_status`, `manage_storage` |
| Registration | `machinery-logistics.ts#unloadGrainToolEntry` (71.5); `machinery/hire-contractor.ts#hireContractorToolEntry` (72) |
| Schema | `hire_contractor` keys include `service`, `fieldId`, `cropId`, `acres`, `bookOnly`; `unload_grain` keys include `machineId`, `binId`, `bushels` (CC7-04) |
| Handler | `unload_grain` moves lot portions and writes `storageStructureId`; `hire_contractor` books crew-days and calls harvest completion |
| Engine mutation | inventory lots (`storageStructureId`, `grainTankRemainderOf`), `machine.grainTankBu`, structures; contractor hire writes a completed work order |
| Scheduler / Night | `advanceWetHoldingClocks` in market-system; `advanceStoragePestsNight` etc.; scheduler fallback alert naming `hire_contractor` |
| Persisted state | lot quantity/value/`storageStructureId`/wet-holding hours; machine tank; `workOrders` synthetic contractor row; contractor bookings |
| Observation | `get_storage_status`, `get_machinery_status`, `GRAIN_TANK_UNLOADED` notice, storage alerts (`storage:aeration:<lot>`) with `manage_storage` |
| Ledger / NAV | contractor hire posts `contractor_expense`/cash; grain stays inventory until sale; NAV reads lot value |
| Invariants | `invariants-foundation` bounds grain tank; inventory invariants check lot quantity/value; storage invariants bound structure quantities |

## Findings touched

- **CC7-04 (Low)** — `structureId` alias missing from exported `unload_grain` schema (binId works).
- **CC7-03 (Medium)** — tank level not published by status.

## Runtime

Not probed.

