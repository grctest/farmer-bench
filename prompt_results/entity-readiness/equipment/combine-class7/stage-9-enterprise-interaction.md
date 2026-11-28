# Stage 9 — Storage/handling interaction — Combine (used class 7)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: receiving asset resolution | `catalog/grain-handling.ts#loadGrainHandlingCatalog` |
| source-verified: bin capacity gate and wet-holding clocks | `engine/storage-logistics.ts#storageCapacityAvailable:481`; `engine/drying.ts#safeStorageMoisture:91` |
| source-verified: contractor custom-hire fallback | `engine/scheduler/index.ts:1198-1201`; `profit-opportunities.ts:311` |
| source-verified: grain only from a legal harvest | `engine/harvest.ts#harvestToInventory:547`; `crop-completion.ts` |

## Trace

`unload_grain` moves bushels to a truck or bin; `loadGrainHandlingCatalog` resolves the receiving asset and `storageCapacityAvailable` gates a full bin. `safeStorageMoisture` and wet-holding clocks start at harvest. `hire_contractor` is a genuine custom-combine fallback when this unit is out of service, and grain never appears from a combine job that never ran. Evidence class: **source-verified**; no dispatcher probe.
