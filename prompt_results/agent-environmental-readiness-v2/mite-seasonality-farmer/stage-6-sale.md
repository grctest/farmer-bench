# Stage 6 - Sale

**Agent goal:** a condemned lot blocks sale and clean honey settles to cash.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | honey sale (`sell_spot`), `manage_bees action=harvest`, `clear_honey_residue` |
| Registration / availability | `honeyTradeBlocked` gated in the apiary dispatcher (`src/farmbench/tools/livestock/apiary.ts:28`); residue tool `src/farmbench/tools/registry/food-safety-residue-lab.ts:308` |
| Handler | `honeyTradeBlocked` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:36`) |
| Engine mutation | inventory lot, cash, residue clearance |
| Scheduler / Night caller | n/a |
| Persisted state / invariants | `chemicalResidueViolation`, lot hold tick |
| Observation / alert | code `HONEY_RESIDUE_VIOLATION` or `HONEY_WITHDRAWAL_ACTIVE` with enabling tool |
| Ledger / NAV | sale posts cash against the lot |
| Source symbol | `src/farmbench/engine/food-safety.ts:932`, `:954` |
| Evidence class | source-verified |

## Trace

`apiarySaleBlocked` returns true for any honey sale while a colony carries a residue violation or
an active withdrawal (`src/farmbench/engine/food-safety.ts:954`). The dispatcher calls
`honeyTradeBlocked` before `sell`, `trade`, `sell_honey` or a harvesting sale
(`src/farmbench/tools/livestock/apiary.ts:28`), returning a coded refusal with the enabling tool.
`clear_honey_residue` clears the residue flag only after disposal or a verified re-sample and never
clears the withdrawal clock (`src/farmbench/engine/food-safety.ts:977`). Clean honey passes the
same gate.

## Stage gates

- Exposed: yes.
- Reachable: yes.
- Executed: yes.
- Effective: yes - blocked lots cannot sell; clean lots can.
- Observable/recoverable: coded refusal + clearance tool.
- Settled/durable: persisted.
- Repeatable/economical: per sale.

**Verdict: fully functional.**
