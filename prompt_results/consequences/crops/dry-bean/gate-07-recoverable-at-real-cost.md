# Gate 7 — Recoverable at real cost (dry bean)

Verdict: **Partial (helpers exist).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Re-dry / aerate / recondition / divert. |
| Handler | `clearWetClockIfDry` (`drying.ts:119`); drying batch planner. |
| Engine mutation | Moisture removal, clock clear, fuel cost. |
| Scheduler/Night caller | Not traced. |
| Persisted state | Lot moisture, cash. |
| Observation/alert | Not traced. |
| Recovery | Bounded by helper design. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | Fuel/shrink. |
| Source symbol | `clearWetClockIfDry`. |
| Evidence class | source-verified helper. |

Dry bean is a `grain` profile, so its wet clock can clear at ≤15% (`drying.ts:126`).
