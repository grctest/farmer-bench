# Gate 4 — Propagating (barley)

Verdict: **Partial (source-verified function).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Harvest/rotation, shared bins. |
| Handler | `rotationPathogenPressure` (`crop-quality.ts:1685`), `fusariumTimingAdjustment` (`crop-quality.ts:1964`), `binMixingSpoilageShare`. |
| Engine mutation | Rotation factor; Fusarium grade adjustment. |
| Scheduler/Night caller | Not traced. |
| Persisted state | `fieldHistory`, bin lots. |
| Observation/alert | Not traced. |
| Recovery | Heading fungicide. |
| Buyer/disposal gate | Feed downgrade. |
| Ledger/NAV | Not traced. |
| Source symbol | `fusariumTimingAdjustment`. |
| Evidence class | source-verified. |

Barley is a cereal host, so a preceding cereal raises Fusarium pressure on a malting lot.
