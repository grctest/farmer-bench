# Stage 11 — Death, disposal and disease failure

**Verdict: Mostly functional.** Mortality/withdrawal/heat-blocked stock cannot become cash; HPAI hold and tank dump are durable failures. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Deadstock sale code + gate first | `src/farmbench/engine/livestock-cohorts.ts:1525-1537` | source-verified |
| Disposal cost | `src/farmbench/engine/predation.ts:130-159`, `:519-551` | source-verified |
| HPAI 14-day milk hold survives ticks | `src/farmbench/engine/livestock-reportable.ts` (`applyDairyHpaiMilkHold`) | source-verified |
| Tank full dump posts real loss | `src/farmbench/engine/dairy-operations.ts:691-718` | source-verified |
| Invariants reject receivable for blocked animal | `src/farmbench/engine/state/invariants.ts:104` | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_predation action=dispose`, `husbandry_task action=dispose`, milk collect/sale.
- **Handler / engine mutation.** Death removes head/value; HPAI sets hold; tank dump books loss; sale gate refuses blocked states.
- **Night caller.** Night predation/disease/tank advance.
- **State + invariants.** Death movement ledger and hold stamps persist.
- **Observation / alert.** Failure notices with next enabling tools.
- **Ledger / NAV.** Disposal fee and dump loss, no receivable for dead cow.
- **Exact source symbols.** `saleGateForHerd` `livestock-cohorts.ts:1493`; `dumpedMilkLossCents` `dairy-operations.ts:691`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Rollback for sale after blocking event: gate re-reads persisted state at call time (source-verified; runtime not probed).
- Mastitis surge and positive screen are durable states (`herd.mastitis`, `scc`, settlement `rejected`). Pass.
