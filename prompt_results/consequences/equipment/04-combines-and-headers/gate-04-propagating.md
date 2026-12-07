# Gate 4 — Propagating

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/machinery-system.ts#workingHeaderMachineId]]`, `pauseWorkOrder`, `[[src/farmbench/engine/harvest.ts#applyHarvestDowntime]]` |
| Spread path | combine ↔ header pair; harvest → truck/bin/dryer capacity |
| Evidence class | source-verified (pair) / unverified (capacity starvation) |

Assessment: a broken combine or header pauses the shared harvest order because
`workingHeaderMachineId` is checked alongside the power unit
(`machinery-system.ts:328-339`, `556-590`). Rock ingestion sets
`outOfService`+`readyTick` on the combine (`harvest.ts:538-567`). Shared hauling
starvation was not traced.
