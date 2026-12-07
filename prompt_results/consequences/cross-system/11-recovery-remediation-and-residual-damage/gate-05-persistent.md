# Gate 5 — Persistent

**Verdict: pass.**

Residual grade, hold, residue debit, wear/replacement history and liability markers survive documented boundaries.

| Field | Trace |
|---|---|
| Public tool/action and schema | sale/status reads; repair, treat, dry |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `drying.ts#effectiveGradeForLot` (persisted refusal/bruise/chilling cap the grade); `market-sale-paths.ts#settledLotPriceCents` (lot-carried quality overrides the label); `sprayer-hygiene.ts#contaminationFactor`; `water-rights.ts#burstActive` (absolute ordinal) |
| Scheduler/Night caller | Night clocks |
| Persisted state | lot grade/moisture/donRisk/germination, contamination maps, burst stamp, treatments, block history |
| Observation/alert | residue/hold notices |
| Recovery action | clean, re-sample, repair, dispose |
| Buyer/disposal gate | same persisted truth at every outlet |
| Ledger/NAV settlement | residue NAV bucket |
| Exact source symbol | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Evidence class | source-verified |

Notes: a caller grade label cannot clear a persisted refusal (`effectiveGradeForLot` returns `sample` on `refusalReason`).
