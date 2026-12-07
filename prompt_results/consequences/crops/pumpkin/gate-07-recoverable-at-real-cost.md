# Gate 7 — Recoverable at real cost (pumpkin)

Verdict: **Partial (not fully verified).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Replant / re-hand-pick / sort / re-cool / diversion. |
| Handler | `replantEconomics`; produce grading. |
| Engine mutation | Cash debit, lot re-grade. |
| Scheduler/Night caller | Not traced. |
| Persisted state | Cash, lot. |
| Observation/alert | Not traced. |
| Recovery | Bounded by helper design. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | Cash. |
| Source symbol | `replantEconomics`, `postharvestProduceGrade`. |
| Evidence class | helpers only. |

No free full-value restoration path was identified in the code read.
