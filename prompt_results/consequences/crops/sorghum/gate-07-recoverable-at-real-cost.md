# Gate 7 — Recoverable at real cost (sorghum)

Verdict: **Partial (not fully verified).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Replant / spray / drying / aeration / disposal. |
| Handler | `replantTriggered`, `replantEconomics` (`src/farmbench/engine/timing-curves.ts`); drying/aeration in `src/farmbench/engine/drying.ts`. |
| Engine mutation | Replant cost and stand reset; drying removes moisture and clears wet clocks for grain/oilseed. |
| Scheduler/Night caller | Not traced. |
| Persisted state | Cash debit, new stand, lot moisture. |
| Observation/alert | Not traced. |
| Recovery | Bounded by helper design; not re-probed. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | Replant/drying cash. |
| Source symbol | `replantEconomics`, `clearWetClockIfDry` (`drying.ts:119`). |
| Evidence class | source-verified for helpers; end-to-end recovery not re-probed. |

`clearWetClockIfDry` only clears clocks for `grain`/`oilseed` profiles (`drying.ts:126`); sorghum is
`grain`, so its wet clock can clear.
