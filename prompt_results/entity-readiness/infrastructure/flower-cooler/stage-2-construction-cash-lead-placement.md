# Stage 2 — Construction, cash, lead and placement


**Verdict: Not functional (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| No cooler build tool exists | source-verified | tools/registry/infrastructure.ts:101-946 (no cooler entry) |
| No cooler build spec / price | source-verified | `STRUCTURE_BUILD_SPECS` only barn/machine_shed (infrastructure-assets.ts:207-239) |
| Construct work orders require a real `structureId` | source-verified | tools/registry-work-orders.ts:296-337 |
| `infrastructureBlocksField` can gate placement for known kinds | source-verified | infrastructure-assets.ts:735-744 |

## Trace

`buildFixedStructure` (infrastructure-assets.ts:285-336) posts one `structures`/`cash` entry but is only wired for barn/shed build specs; `buildGrainBinStructure` (:345-407) is bin-specific. Neither exposes a cooler. `createOperationWorkOrder` construct requires an existing `structureId` (tools/registry-work-orders.ts:296-337), so no agent can book a cooler construction. There is therefore no construction cash, lead time or placement gate for this entity (**F-C4**). `infrastructureBlocksField` is live only for registered infrastructure kinds, not a cooler.
