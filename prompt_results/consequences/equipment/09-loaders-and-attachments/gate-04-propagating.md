# Gate 4 — Propagating

Verdict: **Partially verified**.

| Spread path | Mechanism | Symbol | Evidence |
|---|---|---|---|
| Construct → structure | condition gain, clear linked failure | `repair_structure` (`tools/registry/machinery-repair.ts:538-541`) | source-verified |
| Failed asset → field service | `infrastructureBlocksField` | `engine/infrastructure-assets.ts:1216` | source-verified |
| Storm → structure | condition/resale loss | `applyStructureWeatherDamage` (`:1233`) | source-verified |
| Drainage → field | tile blowout | `get_drainage_status`/`repair_tile` (`tools/registry/infrastructure.ts:878`, `:966`) | source-verified |
| Attachment → loader | shared work-hour/fuel | `workingMachineId` (`engine/machinery-system.ts`) | source-verified (symbol) |

Neighbour/worker/liability propagation was not traced end-to-end (not re-probed).
