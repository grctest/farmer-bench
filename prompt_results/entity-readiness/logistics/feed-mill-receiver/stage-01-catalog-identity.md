# Stage 01 — Catalog identity

**Stage verdict:** Functional; band is provisional (**source-verified** + **committed-artifact**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `feed_mill` receiving row with own band | `catalog/data/grain-handling/receiving.json:26-29` (6,000 bu/day) | committed-artifact |
| Provenance is a low-confidence estimate | `receiving.json:3` | committed-artifact |
| Capacity read from catalog, not caller | `logistics.ts#receivingCapacityBu:128-137` | source-verified |
| Unknown destination falls back to 5,000 bu slot | `logistics.ts:103,136` | source-verified |

**Trace:** receiving catalog → `BUYER_RECEIVING_CAPACITY_BU` → `receivingCapacityBu` → booking gate + matrix. No tool argument can set capacity.

**Findings:** [L-01](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — L-01 provisional 6,000 bu/day feed_mill band**. Current authority/authorities: `catalog/data/grain-handling/receiving.json feed_mill band`, `tools/registry/logistics.ts#BUYER_RECEIVING_CAPACITY_BU`. No dispatcher probe, live provider, `bun test` or full suite was run.
