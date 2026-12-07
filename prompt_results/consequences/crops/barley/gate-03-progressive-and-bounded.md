# Gate 3 — Progressive and bounded (barley)

Verdict: **Partial (source-verified bounds).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Night storage / harvest. |
| Handler | `germinationDecayPctPer30Days`; `mycotoxinRiskIndex`; `grainNightShrinkLoss`. |
| Engine mutation | Germination decay 1/5/12 pp per 30 days (`crop-quality.ts:2145`); bounded shrink. |
| Scheduler/Night caller | Market Night pass (not traced). |
| Persisted state | Lot germination, moisture, DON. |
| Observation/alert | Not traced. |
| Recovery | Aeration. |
| Buyer/disposal gate | Severe moisture 15%. |
| Ledger/NAV | Not traced. |
| Source symbol | `germinationDecayPctPer30Days`. |
| Evidence class | source-verified. |

The germination decay is a three-level step function, not a continuous curve.
