# Gate 2 — Immediate and stateful

The first material effect of every bee omission changes persisted colony, contract, lot, notice, or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Withheld syrup, skipped treatment, ignored queen, spray-adjacent placement, smoke/wet storage | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` |
| Registration/availability predicate | Split, harvest, and contract actions validate queen, population, health, withdrawal, syrup, and season | `src/farmbench/engine/apiary-gates.ts#splitGate` |
| Handler | Mite debit applies only above threshold; recovery +1 at or below; mite clamped to 1 | `src/farmbench/engine/bees.ts#updateColony`; `src/farmbench/engine/bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD` |
| Engine mutation | Immediate health, population, mite, feed, queen, taint, and contract mutations | `src/farmbench/engine/bees.ts#MITE_HEALTH_DEBIT_PER_TICK`; `src/farmbench/engine/apiary-quality.ts#smokeHoneyTaintRisk` |
| Scheduler/Night caller | Night tick is the settlement authority; projections never credit births, deaths, or sales | `src/farmbench/engine/bees.ts#updateColony` |
| Persisted state | Colony health/population/mite/syrup/queen/withdrawal plus honey lots and high-water mark | `src/farmbench/engine/bees.ts#ColonyState` |
| Observation/alert | Mite-above-threshold, starvation, queenless, drift, taint, and winter-risk readouts name the fix | `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` |
| Recovery action | Feed, treat, requeen, reposition, and clean storage mutate the same persisted fields | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore` |
| Buyer/disposal gate | Caller grade, standing, and price marks ignored; state-derived gates rule | `src/farmbench/engine/apiary-quality.ts#honeyGrade` |
| Ledger/NAV settlement | No advisory projection posts to production, inventory, quality, or cash | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass
Evidence class: source-verified
