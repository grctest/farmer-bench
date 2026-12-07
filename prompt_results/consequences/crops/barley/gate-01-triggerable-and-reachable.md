# Gate 1 — Triggerable and reachable (barley)

Verdict: **Partial (source-verified pieces, not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action & schema | Planting, fertiliser, harvest, drying and sale tools; exact schemas not enumerated. |
| Registration / availability | `TOOL_REGISTRY`; predicate not traced. |
| Handler | `plantingFrostStandFails` (`work-order-planning.ts:354`); `maltingBarleyQuality` (`crop-quality.ts:1888`). |
| Engine mutation | Failed stand, protein/moisture/germination grade. |
| Scheduler/Night caller | Harvest completion `crop-quality.ts:2334`. |
| Persisted state | Lot protein, moisture, germination, DON. |
| Observation/alert | Not traced. |
| Recovery | Re-dry / regrade to feed. |
| Buyer/disposal gate | `settledLotPriceCents`. |
| Ledger/NAV | Not traced. |
| Source symbol | `maltingBarleyQuality`. |
| Evidence class | source-verified call sites. |
