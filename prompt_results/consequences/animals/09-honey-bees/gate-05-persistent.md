# Gate 5 — Persistent

Mite load, taint, grade, winter loss, high-water ids, contracts, and buyer standing survive ticks, phases, and year boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | No public tool clears mites, taint, grade, or history except paid treatment and clean storage | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` |
| Registration/availability predicate | Harvest-after-withdrawal enforced; split refuses withdrawn colonies | `src/farmbench/engine/apiary-gates.ts#splitGate` |
| Handler | Disposal and resale retire the colony id while retaining the high-water mark | `src/farmbench/engine/bees.ts#disposeColony`; `src/farmbench/engine/bees.ts#sellHiveColony` |
| Engine mutation | High-water mark stored on extended state; lost ids never reused | `src/farmbench/engine/apiary-gates.ts#withColonyHighWater` |
| Scheduler/Night caller | Winter settlement carries mite, starvation, taint, and storage state into spring | `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` |
| Persisted state | `apiaryColonyHighWater`, colony seams, honey lots, contracts, and standing persist | `src/farmbench/engine/apiary-gates.ts#allocateColonyId` |
| Observation/alert | Rollover readouts still show mite, taint, winter risk, and standing | `src/farmbench/tools/registry/foundation.ts#apiaryQuality` |
| Recovery action | Replaced colonies inherit no phantom premium; weak survivors stay weak | `src/farmbench/engine/bees.ts#sellHiveColony` |
| Buyer/disposal gate | Grade and standing gates read the same persisted truth after rollover | `src/farmbench/engine/apiary-quality.ts#honeyGrade`; `src/farmbench/engine/apiary-quality.ts#buyerStanding` |
| Ledger/NAV settlement | Contract history and NAV survive snapshots, replay, and year rollover | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified
