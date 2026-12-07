# Gate 2 — Immediate and stateful (potato)

Verdict: **Passed (source-verified).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Harvest. |
| Handler | `potatoCureOutcome` (`crop-quality.ts:136`). |
| Engine mutation | Grade (US No.1/No.2/sample), `storability`, `storageLossPctPer30Days` written. |
| Scheduler/Night caller | Harvest completion (`crop-quality.ts:917`). |
| Persisted state | Lot grade, storability, curing days. |
| Observation/alert | Forecast `potatoFieldCureForecast` (`crop-quality.ts:218`). |
| Recovery | Re-cure / sort. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | n/a. |
| Source symbol | `potatoCureOutcome`. |
| Evidence class | source-verified. |

A delayed, blighted or early lift is persisted as a lower storability and grade, not a notice.
