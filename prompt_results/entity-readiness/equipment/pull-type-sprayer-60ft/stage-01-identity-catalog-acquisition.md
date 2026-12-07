# Stage 01 - Identity, catalog and acquisition

**Stage question:** Does `sprayer_pull_60ft` resolve once as a sprayer T1 `spray` implement with 2,200,000 / 1,155,000 / 49,500 c and a 7-day lead; does a used purchase arrive 58/2000 h while the starting unit is 60 with an 800,000 c anchor; do buy/lease debit once and activate after the lead?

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
| Catalog 2,200,000 / 1,155,000 / 49,500 c, lead 7, 75 hp, 18.3 m, 7 ac/h, capability `spray` | `src/farmbench/catalog/data/equipment.json` (sprayer_pull_60ft) | source-verified | Confirmed |
| Starting fleet 60 / 800,000 c | `equipment.json` `starting_fleet` | source-verified | Confirmed |
| Used 58 / 2000 h | `src/farmbench/tools/registry/machinery.ts` (1154-1156) | source-verified | Confirmed |
| Lead stamped / horizon check | `machinery.ts` (959-975, 1214-1222) | source-verified | Confirmed |
| T1 no tier gate | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` | source-verified | Confirmed |

## Trace

`buy_machine`/`lease_machine` -> catalog -> cash -> `availableOrdinal = today + 7` -> machine -> ledger -> `buyMachine`.

## Source-verified specifics and gaps

- All catalog facts match the prompt (source-verified). No gap.
