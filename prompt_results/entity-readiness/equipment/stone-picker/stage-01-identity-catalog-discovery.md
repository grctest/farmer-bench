# Stage 1 — Identity, catalog and discovery

**Question:** Is `stone_picker` exactly one entry with the published literals and a live `stone_pick` operation, and is the price triplet consumed?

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
| One entry: 1,500,000¢ / 787,500¢ / 33,750¢, lead 0, 75 hp, 2.4 m, 3 ac/h, `stone_pick` | `src/farmbench/catalog/data/equipment.json` id `stone_picker` | source-verified | Pass |
| `stone_pick` is a real operation | `src/farmbench/catalog/equipment.ts:8`; `WORK_ORDER_OPERATIONS` `src/farmbench/engine/scheduler/work-orders.ts:72` | source-verified | Pass |
| Catalog validates, no orphan implement | `parseEquipmentCatalog` `equipment.ts:191`; `assertNoOrphanImplements` `:250` | source-verified | Pass |
| Price triplet consumed | `registry/machinery.ts:884`; lease `:1653` | source-verified | Pass |
| No duplicate/shadow entry, not a cultivator | single id; `kind: stone_picker` | source-verified | Pass |
| T1/75 hp not silently upgraded | catalog `tier: T1`, `required_power_hp: 75`; `machineTierAllowedFor` `equipment-acquisition.ts:44` | source-verified | Pass |

## Trace

`get_machinery_status` catalog view → `buy_machine`/`lease_machine` consume prices → `start_work_order {operation:'stone_pick'}`.

## Specifics and gaps

- `acres_per_hour` is published (3), so capacity uses the literal rather than the width plan.
