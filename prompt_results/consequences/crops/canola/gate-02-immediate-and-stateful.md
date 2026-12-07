# Gate 2 — Immediate and stateful (canola)

Verdict: **Partial (source-verified).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Plant / hive / Night tick. |
| Handler | `advanceFieldCrop` (`agronomy.ts:1939`). |
| Engine mutation | Stand quality, pollination shortfall, `shatterPct`. |
| Scheduler/Night caller | `agronomy.ts:1939`. |
| Persisted state | `cropStand.qualityHistory`, `shatterPct` (`phenology.ts:212`). |
| Observation/alert | Shatter alert (`observe-alerts.ts:1338`). |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | n/a. |
| Source symbol | `etWaterQualityFactor`, `canolaShatterPct`. |
| Evidence class | source-verified. |

Canola's `shatterPct` is a persisted stand field, so delayed harvest is stateful, not a notice.
