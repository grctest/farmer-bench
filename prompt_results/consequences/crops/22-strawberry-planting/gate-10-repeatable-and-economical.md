# Gate 10 — Repeatable and economical (strawberry)

A second season reaches terminal state in source terms with guard paths failing safely; technical support is reported separately from provisional economics.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action and schema | Full lifecycle tools exist: establish, prune, thin, advisory yield, harvest, sell, dispose, remove, status | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` |
| Registration/availability predicate | Every guard fails safe with a code before mutation; availability predicates are pure | Rejection codes across `#establishBlock`, `#pruneBlock`, `#thinFruit`, `#harvestBlock` |
| Handler | First-year harvest permitted at age 1; second harvest same year rejects | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` bearing gate and `ALREADY_HARVESTED` |
| Engine mutation | Second-season factor reads persisted history, stamps, and tags with no reset | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` history and stamp terms |
| Scheduler/Night caller | No harness-crashing scheduled path found; synchronous tools return state or code | Searched scheduler/Night paths |
| Persisted state | Care stamps, history, age, structure, tags, and unharvested status cross day 365/730 intact | Gate 05 evidence chain |
| Observation/alert | Pre-commitment profiles disclose the provisional issue so the agent prices the risk | `FAST_BEARING_PERENNIAL_PROVISIONAL` disclosure in `get_perennial_profiles` |
| Recovery action | Support cost is bounded: 12,000c/acre prune and 18,000c/acre thin per year plus hours | Strawberry care cost rows |
| Buyer/disposal gate | Haircut sale, refusal, and paid disposal keep the second season free of value leaks | `#sellPerennialFruitLot`, `#FRUIT_REFUSED_GRADES`, `#disposePerennialFruitLot` |
| Ledger/NAV settlement | Revenue is haircut-gated and single-posted; economics stay inside the provisional band | `src/farmbench/engine/scoring.ts#computeNav` structures and cash buckets |

Verdict: Not verifiable (runtime execution not probed); source shows a second season reachable and economics confined to the disclosed provisional band
Evidence class: source-verified for structure; runtime portion explicitly not probed.
