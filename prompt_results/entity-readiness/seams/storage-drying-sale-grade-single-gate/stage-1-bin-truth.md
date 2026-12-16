# Stage 1: Bin truth

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Bin intake through `manage_storage`/haul tools | `src/farmbench/tools/registry/storage.ts` |
| Reachable | Bin capacity and a real lot | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` |
| Executed | `binMixingDecision` derives spread from resident and incoming lots | `src/farmbench/engine/storage-logistics.ts:1168` |
| Effective | No caller moisture argument; blended moisture is computed | same |
| Observable | Decision data returned to the handler | same |
| Settled | Lot moisture copy rewritten through `withAerationMetadata` | `lat.md/crop-operations.md#Hauling and storage` |
| Repeatable | Co-storage stamps cleared on transfer | `storage-logistics.ts#clearCoStorageStamps` |

## Trace and notes

- Mixing is priced from persisted lot moisture and the incoming quantity, not a caller label.
- The co-stored risk index is refreshed nightly (`applyCoStoredRiskIndexesNight`), so a warm wet mate raises the risk read for the others.

Findings: none.
