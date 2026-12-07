# Gate 3 — Progressive and bounded (canola)

Verdict: **Partial (source-verified bounds; composition of shatter curves is a concern).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Night tick + harvest. |
| Handler | `etDeficitYieldFactor`, `shatterLossFactor`, `canolaShatterPct`, `grainNightShrinkLoss`. |
| Engine mutation | Yield clamped [0,1]; canola shatter clamped 0–25% (`crop-quality.ts:2089`). |
| Scheduler/Night caller | Harvest branch `crop-completion-harvest.ts:601`, `:1155`. |
| Persisted state | Lot quantity/grade/moisture. |
| Observation/alert | Shatter alert. |
| Recovery | Drying. |
| Buyer/disposal gate | Severe moisture 13%. |
| Ledger/NAV | Not traced. |
| Source symbol | `canolaShatterPct`, `shatterLossFactor`. |
| Evidence class | source-verified. |

Both the generic `shatterLossFactor` (line 601) and `canolaShatterPct` (line 1155) reduce the canola
exposure factor, so pod-shatter loss may compose from two curves; see finding C1.
