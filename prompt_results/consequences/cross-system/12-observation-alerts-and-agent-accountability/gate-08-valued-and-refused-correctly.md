# Gate 8 — Valued and refused correctly

**Verdict: pass.**

Sale/disposal gates use persisted truth regardless of whether a warning was shown or ignored.

| Field | Trace |
|---|---|
| Public tool/action and schema | sale, donation, processing and disposal tools |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`; `src/farmbench/engine/lender.ts#lienSaleGuard` |
| Scheduler/Night caller | n/a |
| Persisted state | hold, residue, grade, lien |
| Observation/alert | may be hidden under reduced observability |
| Recovery action | clean, treat, re-sample, release lien |
| Buyer/disposal gate | same persisted truth at every outlet |
| Ledger/NAV settlement | settlement at persisted grade |
| Exact source symbol | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Evidence class | source-verified |

Notes: `buildDayPrompt` records unobservable critical alerts with
`presentInPrompt:false` under reduced observability, so a hidden warning is
disclosed as hidden rather than silently erased.
