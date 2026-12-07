# Gate 7 — Recoverable at real cost (potato)

Verdict: **Partial (helpers exist).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Replant / spray / re-cure / sort / cull diversion / plow. |
| Handler | `replantEconomics`; `potatoCureOutcome`; `postharvestProduceGrade`. |
| Engine mutation | Cash debit, re-grade, storability change. |
| Scheduler/Night caller | Not traced. |
| Persisted state | Cash, lot, plow obligation. |
| Observation/alert | Not traced. |
| Recovery | Bounded by helper design. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | Cash. |
| Source symbol | `replantEconomics`, `potatoCureOutcome`. |
| Evidence class | source-verified helpers. |

No free full-value restoration path was identified in the code read.
