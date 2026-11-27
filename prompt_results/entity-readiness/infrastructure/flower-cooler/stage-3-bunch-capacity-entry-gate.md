# Stage 3 — Capacity in bunches and the entry gate


**Verdict: Not functional (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| No bunch-capacity field | source-verified | state/storage-state.ts (no `bunchCapacity`) |
| `storageCapacityAvailable` counts structure units, not bunches | source-verified | storage-logistics.ts (bushel/L/sq_ft based) |
| `hold_flowers` does not check capacity | source-verified | tools/registry/storage.ts:1034-1129 |
| No over-capacity rejection code | source-verified | same |

## Trace

`holdFlowers` validates only that the lot is an ornamental bunch lot (`isFlowerLot`, unit `bunch`), positive quantity, and that temperature/RH come from the catalog profile; it then writes `storageQuality` and returns `OK` (storage.ts:1049-1129). There is no structure to fill, no remaining-capacity computation and no `OVER_CAPACITY` rejection, so a full/over-capacity store cannot refuse or emit a next-step notice. Grain-bin/root-cellar capacity logic (`binEntryAllowed`, `storageCapacityAvailable`) is not reused for bunches, which is correct, but no bunch-capacity equivalent exists (**F-C2**).
