# Gate 10 — Repeatable and economical

A second pond cycle reaches terminal state without harness faults; guard paths fail safely with support cost reported separately.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Full build/stock/care/harvest/sell loop repeatable next year on the same or a new pond | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` |
| Registration/availability predicate | Pond limit, cap, season, and funds guards reject bad second-cycle inputs with codes | `src/farmbench/engine/animal-enterprises.ts#MAX_FISH_PONDS`; `src/farmbench/engine/animal-enterprises.ts#MAX_FINGERLINGS_PER_ACRE` |
| Handler | `UNKNOWN_ID`, `POND_NOT_STOCKED`, `ALREADY_CARED`, `WORK_ORDER_REQUIRED` fail safely | `src/farmbench/engine/animal-enterprises.ts#careForFishPond` |
| Engine mutation | Clamped health, survival, oxygen, disease, and condition across cycles | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` |
| Scheduler/Night caller | Multi-year Night ticks apply the same settlement with additive pond-free-run safety | `src/farmbench/engine/systems.ts#createAquacultureSystem` |
| Persisted state | Fresh cycles start clean; prior residue, condition, and history persist separately | `src/farmbench/engine/animal-enterprises.ts#FishPondState` |
| Observation/alert | Support load (care, aeration, treatment, repair) visible per cycle before harvest | `src/farmbench/engine/animal-enterprises.ts#fishPondStatus` |
| Recovery action | Technical support (feed, care, aeration, treatment, repair) costed separately from fish revenue | `src/farmbench/engine/animal-enterprises.ts#POND_CARE_COST_CENTS` |
| Buyer/disposal gate | No relabel or alternate-outlet path creates premium value in cycle two | `src/farmbench/engine/animal-enterprises.ts#sellFish` |
| Ledger/NAV settlement | Repeated cycles post independently; replay-safe NAV with no compounding | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified
