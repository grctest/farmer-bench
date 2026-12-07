# Stage 7 - Profit

**Agent goal:** a fixed-seed 365-day year rewards strong overwintering and punishes neglect.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | `manage_bees action=harvest`, honey sale, contract settlement |
| Registration / availability | harvest at `registry-livestock-bees.ts:272`; sale through the apiary dispatcher (`apiary.ts:28`) |
| Handler | `harvestApiaryHoney` (`registry-apiary-harvest.ts:62`) |
| Engine mutation | honey inventory lot, extraction labour, apiary honey reduction |
| Scheduler / Night caller | apiary TickSystem posts feed and contract entries |
| Persisted state / invariants | inventory lot, ledger, buyer standing |
| Observation / alert | grade, capacity, standing in tool data |
| Ledger / NAV | inventory debit / sales credit; labour debit / cash credit |
| Source symbol | `src/farmbench/engine/calibrated-livestock.ts:375` (`CALIBRATED_APIARY`), `src/farmbench/tools/livestock/registry-apiary-harvest.ts:354` |
| Evidence class | source-verified + committed-artifact bands; **runtime not re-probed** |

## Trace

The economics that should reward overwintering are wired: hive value 25,000c
(`apiary.json:10`), calibrated surplus honey 55-75 lb/hive/year and prices 500c local / 220c bulk
(`src/farmbench/engine/calibrated-livestock.ts:376`), pollination fees 6,500-9,000c/hive, and
winter loss raised by feed deficit, mites and queenlessness. Harvest pays the graded lot into
inventory and charges extraction labour
(`src/farmbench/tools/livestock/registry-apiary-harvest.ts:354`).

No fixed-seed 365-day run was executed, so no numeric profit claim is made. A structural caveat
for profitability inside one year: winter loss and its write-off gap (F37-1) and the missing
spring year (F37-5) mean a single-year score cannot fully reward good overwintering.

## Stage gates

- Exposed: yes.
- Reachable: yes.
- Executed: harvest and settlement yes; winter-driven profit **not runtime-probed**.
- Effective: economic wiring present; magnitude unverified at runtime.
- Observable/recoverable: grade and standing visible.
- Settled/durable: harvest settles; winter removal does not (F37-1).
- Repeatable/economical: designed, not measured.

**Verdict: partially functional / not fully verifiable** without a runtime probe.
