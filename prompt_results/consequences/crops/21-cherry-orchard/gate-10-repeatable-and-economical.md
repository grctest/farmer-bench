# Gate 10 — Repeatable and economical (cherry)

A multi-year run reaches terminal state in source terms with guard paths failing safely; technical support is reported separately from in-horizon economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action and schema | Full lifecycle tools exist: establish, prune, thin, advisory yield, harvest, sell, dispose, remove, status | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` |
| Registration/availability predicate | Every guard fails safe with a code before mutation; availability predicates are pure | Rejection codes across `#establishBlock`, `#pruneBlock`, `#thinFruit`, `#harvestBlock` |
| Handler | Juvenile harvest rejects `NOT_BEARING` to age 5, so no in-horizon monetization path exists | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` bearing gate |
| Engine mutation | Five-year bearing arithmetic is exact: age 5+ required against 2,000,000c/acre cost | `PERENNIAL_PROFILES` cherry row |
| Scheduler/Night caller | No harness-crashing scheduled path found; synchronous tools return state or code | Searched scheduler/Night paths |
| Persisted state | The block persists as a NAV asset across 365/730-day boundaries with no reset | Gate 05 evidence chain |
| Observation/alert | Horizon warnings fire pre-commitment so the agent can avoid a juvenile block | `paybackBeyondHorizon`, `noMonetizationPath`, `get_perennial_status` warning |
| Recovery action | Support cost is bounded: 26,000c/acre prune and 28,000c/acre thin per year plus hours | Cherry care cost rows |
| Buyer/disposal gate | No buyer exists in-horizon; disposal and removal exits are priced but realize no profit | `#disposePerennialFruitLot`, `#removeBlock` salvage at worn resale |
| Ledger/NAV settlement | Capital sits in structures/NAV; establishment is a cost, never a profit, inside the horizon | `src/farmbench/engine/scoring.ts#computeNav` structures bucket |

Verdict: Not verifiable (runtime execution not probed); source shows terminal state reachable and economics negative by disclosed design
Evidence class: source-verified for structure; runtime portion explicitly not probed.
