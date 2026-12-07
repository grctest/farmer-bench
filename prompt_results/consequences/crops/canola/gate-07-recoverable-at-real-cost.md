# Gate 7 — Recoverable at real cost (canola)

Verdict: **Partial (helpers exist).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Replant / hive / spray / drying. |
| Handler | `replantEconomics`, `clearWetClockIfDry` (`drying.ts:119`). |
| Engine mutation | Cash debit, stand reset, moisture removal. |
| Scheduler/Night caller | Not traced. |
| Persisted state | Cash, stand, lot. |
| Observation/alert | Not traced. |
| Recovery | Bounded by helper design. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | Replant/drying cash. |
| Source symbol | `replantEconomics`. |
| Evidence class | source-verified helpers. |

Canola is `oilseed`, so its wet clock can clear below the 10% safe ceiling (`drying.ts:126`).
