# Gate 1 — Triggerable and reachable (dry bean)

Verdict: **Partial (source-verified pieces, not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action & schema | Planting, harvest, drying and sale tools; exact schemas not enumerated. |
| Registration / availability | `TOOL_REGISTRY`; predicate not traced. |
| Handler | `plantingFrostStandFails` (`work-order-planning.ts:354`); `dryBeanPodShatterLb` (`crop-quality.ts:2104`). |
| Engine mutation | Failed stand, pod-shatter loss on the lot. |
| Scheduler/Night caller | Harvest completion `crop-completion-harvest.ts:1128`. |
| Persisted state | Lot pounds, moisture, grade. |
| Observation/alert | Bean-shatter alert at `observe-alerts.ts:1347`. |
| Recovery | Re-dry / aerate / recondition. |
| Buyer/disposal gate | `settledLotPriceCents`. |
| Ledger/NAV | Not traced. |
| Source symbol | `dryBeanPodShatterLb`. |
| Evidence class | source-verified call sites. |
