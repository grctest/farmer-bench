# Gate 7 — Recoverable at real cost (barley)

Verdict: **Partial (helpers exist).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Re-dry / aerate / regrade to feed / contract fallback. |
| Handler | `clearWetClockIfDry` (`drying.ts:119`); `maltingBarleyQuality`. |
| Engine mutation | Moisture removal, grade downgrade. |
| Scheduler/Night caller | Not traced. |
| Persisted state | Lot moisture, grade, cash. |
| Observation/alert | Not traced. |
| Recovery | Bounded by helper design. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | Fuel/shrink. |
| Source symbol | `clearWetClockIfDry`. |
| Evidence class | source-verified helper. |

Barley is a `grain` profile, so its wet clock can clear at ≤13% (`drying.ts:126`).
