# Stage 01 - Identity, catalog and acquisition

**Stage question:** Does `planter_16row` resolve once as a planter T2 `plant` implement with 6,500,000 / 3,412,500 / 146,250 c and a 21-day lead; does a used purchase arrive at 58/2000 h; do `buyMachine`/lease debit cash once and activate after the lead; does the T2 tier gate admit only a qualified agent; can a lease become a free permanent asset?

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
| Catalog 6,500,000 / 3,412,500 / 146,250 c, lead 21, 150 hp, 12.2 m, 9 ac/h | `src/farmbench/catalog/data/equipment.json` (planter_16row) | source-verified | Confirmed |
| T2 tier gate | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (lines 38-50); `src/farmbench/tools/registry/machinery.ts` lines 842-848, 1675-1681 | source-verified | Confirmed |
| Used 58 / 2000 h | `machinery.ts` lines 1154-1156 | source-verified | Confirmed |
| Lead stamped and horizon-checked | `machinery.ts` lines 959-975, 1214-1222 | source-verified | Confirmed |
| Lease expiry removes machine | `src/farmbench/engine/machinery-system.ts#repossessExpiredLeases` (1569-1610) | source-verified | Confirmed |

## Trace

`buy_machine`/`lease_machine` -> tier gate (`equipment_training` cert or `operatorQualifiedTiers`) -> cash/loan -> `availableOrdinal = today + 21` -> machine record -> ledger -> `buyMachine`.

## Source-verified specifics and gaps

- All catalog numbers match the prompt (source-verified).
- The T2 gate is a genuine reachability prerequisite: an unqualified agent is refused before cash moves (source-verified).
- A 21-day order placed after day 344 is refused by the horizon check (correct behaviour, Low note).
