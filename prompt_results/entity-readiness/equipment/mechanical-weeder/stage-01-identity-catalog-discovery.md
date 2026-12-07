# Stage 1 — Identity, catalog and discovery

**Question:** Is `mechanical_weeder` exactly one entry with the published literals and a live `weed` operation, not collapsed into the row hoe?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| One entry: 900,000¢ / 472,500¢ / 20,250¢, lead 0, 75 hp, 6.1 m, `weed` | `src/farmbench/catalog/data/equipment.json` id `mechanical_weeder` | source-verified | Pass |
| `weed` is a real operation | `EQUIPMENT_OPERATIONS` `equipment.ts:8`; `WORK_ORDER_OPERATIONS` `scheduler/work-orders.ts:72` | source-verified | Pass |
| Distinct from the row hoe | separate machine ids/kinds; `weedToolForOrder` reads the bound attachment `crop-operations.ts:1614` | source-verified | Pass |
| Catalog validates | `parseEquipmentCatalog` `equipment.ts:191` | source-verified | Pass |
| Price triplet consumed | `registry/machinery.ts:884`; lease `:1653` | source-verified | Pass |

## Trace

Catalog view → buy/lease → `start_work_order {operation:'weed', implementId}`.

## Specifics and gaps

- The weeder has no `acres_per_hour`, so capacity is derived from width 6.1 m × 6 kph × efficiency (Stage 6).
