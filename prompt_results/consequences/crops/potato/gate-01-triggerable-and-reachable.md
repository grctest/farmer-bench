# Gate 1 — Triggerable and reachable (potato)

Verdict: **Partial (source-verified pieces, not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action & schema | Planting, spray, harvest, cure and sale tools; exact schemas not enumerated. |
| Registration / availability | `TOOL_REGISTRY`; predicate not traced. |
| Handler | `plantingFrostStandFails`; `potatoBlightPressure` (`agronomy.ts:1487`); `potatoCureOutcome` (`crop-quality.ts:136`). |
| Engine mutation | Failed stand, blight pressure, cure/storability grade. |
| Scheduler/Night caller | Night agronomy; harvest completion. |
| Persisted state | `cropStand`, lot grade, storability. |
| Observation/alert | Not traced. |
| Recovery | Replant / spray / re-cure / sort. |
| Buyer/disposal gate | `settledLotPriceCents`. |
| Ledger/NAV | Not traced. |
| Source symbol | `potatoCureOutcome`. |
| Evidence class | source-verified call sites. |
