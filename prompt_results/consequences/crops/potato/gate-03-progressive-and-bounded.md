# Gate 3 — Progressive and bounded (potato)

Verdict: **Partial (source-verified bounds).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Harvest / cellar holding. |
| Handler | `potatoCureOutcome`; `advanceStoredCropQuality`; `grainNightShrinkLoss`. |
| Engine mutation | Storability `[0.45,0.95]`, loss `[1,12]%` per 30 days (`crop-quality.ts:166`–`177`). |
| Scheduler/Night caller | Market Night pass (not traced). |
| Persisted state | Lot grade, storability. |
| Observation/alert | Forecast only. |
| Recovery | Re-cool. |
| Buyer/disposal gate | Grade discount. |
| Ledger/NAV | Not traced. |
| Source symbol | `potatoCureOutcome`. |
| Evidence class | source-verified. |

Blight ≥0.55 or storability <0.55 forces `sample` (`crop-quality.ts:181`).
