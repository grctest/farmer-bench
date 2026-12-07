# Stage 01 - Identity, catalog and acquisition

**Stage question:** Does `planter_8row` resolve once as a planter T1 `plant` implement with 1,800,000 / 945,000 / 40,500 c and a 0-day lead; does a used purchase arrive at 58/2000 h while the starting unit is 65 with a 1,000,000 c anchor; do `buyMachine`/lease debit cash once and make it available without skipping a lead check?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Catalog row 1,800,000 / 945,000 / 40,500 c, lead 0, 75 hp, 6.1 m, 5 ac/h, capability `plant` | `src/farmbench/catalog/data/equipment.json` (planter_8row) | source-verified | Confirmed |
| Starting fleet 65 / 1,000,000 c | `equipment.json` `starting_fleet` | source-verified | Confirmed |
| Used arrives 58 / 2000 h | `src/farmbench/tools/registry/machinery.ts` lines 1154-1156 | source-verified | Confirmed |
| T1 needs no tier qualification | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` | source-verified | Confirmed |
| Lead-time horizon check always runs | `src/farmbench/tools/registry/machinery.ts` lines 959-975 | source-verified | Confirmed |
| Replay/idempotency marker | `machinery.ts` lines 918-950 | source-verified | Confirmed |
| Duplicate acquisition refused | `machinery.ts` lines 952-958 | source-verified | Confirmed |

## Trace

`buy_machine`/`lease_machine` -> catalog row -> (T1: no gate) -> cash/loan -> `availableOrdinal = today + 0` -> machine record -> `applyEffects` cash/equipment legs -> `buyMachine` appends. A 0-day lead means `machineDelivered` is true immediately; the horizon check is still evaluated but cannot fail for lead 0.

## Source-verified specifics and gaps

- All catalog numbers match the prompt (source-verified).
- No gap at this stage. The used-immediate rule is harmless here because the catalog lead is already 0.
