# Gate 05 — persistent

Persistent — material effects survive the next tick, phase and crop-year boundary for their documented duration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Year rollover with wear/debt/contamination/receivables retention | rollover path |
| Registration/availability predicate | Rollover guards preserve truck wear, repair debt, lot provenance, wet holding, receivables, standing | rollover invariants |
| Handler | Carry-over resumes queued hauls without duplicating receipts | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Engine mutation | No reset of wear, debt, contamination, wet holding, penalties, standing | durable mutation |
| Scheduler/Night caller | Night/year-boundary hooks converge; deterministic `L-<order.id>-ELEV` blocks duplicate lots | deterministic receipt id |
| Persisted state | Receivables, delivery penalties and buyer standing survive boundary | year-boundary state |
| Observation/alert | Carryover delivery/debt observations | rollover alerts |
| Recovery action | Next-season repair/rebook retains history | history-preserving recovery |
| Buyer/disposal gate | Aged receivables/provenance lots gated identically after rollover | durable gate |
| Ledger/NAV settlement | No duplicate receipt/fee on replay or rollover | idempotent settlement |

Verdict: Partially functional

Evidence class: source-verified
