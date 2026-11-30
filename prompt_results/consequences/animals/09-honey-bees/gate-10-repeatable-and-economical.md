# Gate 10 — Repeatable and economical

A second season and colony cycle reaches terminal state without harness faults; guard paths fail safely with support cost reported separately.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Full establish/feed/treat/requeen/split/contract/harvest/dispose/resell loop repeatable | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` |
| Registration/availability predicate | Split, contract, and resale guards reject bad second-cycle inputs with codes, not crashes | `src/farmbench/engine/apiary-gates.ts#splitGate`; `src/farmbench/engine/bees.ts#sellHiveColony` |
| Handler | `UNKNOWN_ID`, `NO_LIVE_COLONY`, `COLONY_DISTRESSED`, withdrawal blocks fail safely | `src/farmbench/engine/bees.ts#disposeColony`; `src/farmbench/engine/bees.ts#sellHiveColony` |
| Engine mutation | Clamped health, mite, population, taint, and storage across seasons | `src/farmbench/engine/bees.ts#updateColony` |
| Scheduler/Night caller | Multi-year Night ticks apply the same winter and storage settlement | `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` |
| Persisted state | High-water ids, contract history, and standing persist; fresh colonies start clean | `src/farmbench/engine/apiary-gates.ts#allocateColonyId` |
| Observation/alert | Winter-risk and split-readiness bands bound support load per cycle | `src/farmbench/engine/bees.ts#deriveWinterRisk` |
| Recovery action | Technical support (feed, treatment, requeen, storage) costed separately from honey revenue | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore` |
| Buyer/disposal gate | No relabel or alternate-outlet path creates premium value in cycle two | `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` |
| Ledger/NAV settlement | Repeated cycles post independently; replay-safe NAV with no compounding | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified
