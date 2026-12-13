# Stage 9 - Interaction with storage/handling and the enterprise it serves

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Loader-bound construct order is the consumer of `repair_structure` | `src/farmbench/tools/registry/machinery-repair.ts` (`repair_structure`: `structure.lastConstructWorkOrderId`, `lastConstructMachineId`, `constructReady`) | source-verified |
| Structure repair restores condition and resale | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConditionWrite` | source-verified |
| Full repair clears linked storage failure | `#clearLinkedStorageFailure` (sets asset `failed: false`, `conditionPct: 100`) | source-verified |
| Failed bin/silo raises spoilage 0.25 each (capped 2x) | `#FAILED_BIN_SPOILAGE_STEP`, `#failedStorageSpoilageFactor` | source-verified |
| Storage capacity downstream read | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | source-verified |
| Contractor fallback | `src/farmbench/tools/registry/machinery.ts` (`get_contractor_market`); `src/farmbench/engine/equipment-acquisition.ts#contractorHireCents` | source-verified |

## Notes

- No structure is repaired by a job the loader never performed: the construct completion stamps the work-order and machine IDs, and `repair_structure` re-checks both against the live machine (delivered, not grounded, not out of service, not laid up, catalog `construct`).
- A partial repair leaves `constructReady: false`, so a second repair needs a new construct job; a full repair clears the linked bin/silo failure and its spoilage factor.
- `constructReady` is false when the construct order completed with no machine bound (`machineId === null`).
