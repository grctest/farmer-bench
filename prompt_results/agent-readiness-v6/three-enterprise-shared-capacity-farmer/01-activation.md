# Stage 1 - Activation

Three domains (dairy, flowers, apiary) must activate from opening state and each contribute its own tick set without starving the others.

## Trace

- **Exposed.** Each domain has registry entries in the normal tool surface (livestock/dairy actions, flower crop and cooler actions, apiary `manage_bees`) plus Night systems in the scheduler.
- **Reachable.** `availableToolsForState` filters by phase/domain, not by enterprise count; `active-domains.ts` derives active domains from persisted state (herds, fields, colonies), so three enterprises can coexist.
- **Executed.** The scheduler runs each registered Night system in order: livestock/dairy, apiary, crop completion (which reads the flower cooler), automation/power, events. Nothing partitions the tick by enterprise; each system advances its own state.
- **Effective.** Dairy produces milk and reserves parlor crew hours, apiary advances colonies and chores, flower harvests gate on the shared flower cooler capacity. Shared labour is subtracted from one budget, not three.
- **Observable.** Domain status tools (`get_herd_status`, apiary status, flower/crop status) report each enterprise separately; capacity truth is one readout.
- **Settled.** Each enterprise posts its own revenue to the ledger; shared costs post once at farm level.
- **Repeatable.** A second season reuses the same seams; year-boundary resets (lay-up, windows) are state-derived.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Scheduler/Night | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Domain activation | registry | - | - | - | `livestock`, `fields`, `apiary` | [[src/farmbench/engine/active-domains.ts]] | source-verified |
| Dairy tick | milking actions | dairy handlers | milk, tank | livestock Night | herd, inventory | [[src/farmbench/engine/dairy-operations.ts]] | source-verified |
| Flower cooler | harvest/storage | `flowerCoolerCapacityGate` | cooler load | crop completion | structures, lots | [[src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate]] | source-verified |
| Apiary tick | `manage_bees` | apiary handlers | colony state | apiary Night | `apiary[]` | [[src/farmbench/engine/bees.ts]] | source-verified |
| Scheduler | - | - | - | `runSchedulerPhase` | work orders | [[src/farmbench/engine/scheduler/index.ts]] | source-verified |

## Result

**Fully functional.** Three domains can coexist and each advances from persisted state; they contend only through shared pools. Not runtime-probed.
