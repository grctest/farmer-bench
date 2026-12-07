# Gate 7 — Recoverable at real cost (sunflower)

Verdict: **Partial (helpers exist, end-to-end not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Replant / hive booking / spray / drying / disposal. |
| Handler | `replantEconomics` (`src/farmbench/engine/timing-curves.ts`); drying (`drying.ts`). |
| Engine mutation | Cash debit, stand reset, moisture removal. |
| Scheduler/Night caller | Not traced. |
| Persisted state | Cash, stand, lot. |
| Observation/alert | Not traced. |
| Recovery | Bounded by helper design. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | Replant/drying cash. |
| Source symbol | `replantEconomics`, `clearWetClockIfDry` (`drying.ts:119`). |
| Evidence class | source-verified helpers. |

Sunflower is an `oilseed` profile, so its wet-holding clock can clear when dried below the 10% safe
ceiling (`drying.ts:126`, `grain-handling.json:240`).
