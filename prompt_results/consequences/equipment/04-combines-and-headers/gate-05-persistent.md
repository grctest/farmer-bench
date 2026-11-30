# Gate 05 — persistent

Persistent — material effects survive the next tick, phase and crop-year boundary for their documented duration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Year rollover + stored-lot retention + repair-debt carry | rollover path |
| Registration/availability predicate | Rollover guards preserve wear/settings/debt/lot quality | rollover invariant checks |
| Handler | Carry-over resumes queued harvest without resetting lot grade | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Engine mutation | Wear, settings, repair debt, lot grade/contamination and wet holding/spoilage persist | multi-season memory |
| Scheduler/Night caller | Night/year-boundary hooks converge without duplicate loss | hook convergence + `hasCombineLossApplied` |
| Persisted state | No reset of wear, settings, repair debt, lot grade/contamination, wet holding or lost sale value | year-boundary state |
| Observation/alert | Carryover observations disclose residual quality/debt | rollover alerts |
| Recovery action | Next-season clean/service retains history; no silent regrade | history-preserving recovery |
| Buyer/disposal gate | Aged/contaminated lots gated identically after rollover | durable gate |
| Ledger/NAV settlement | Receivables/liabilities/NAV survive rollover without recompounding | `src/farmbench/engine/scoring.ts#computeNav` durability |

Verdict: Partially functional

Evidence class: source-verified
