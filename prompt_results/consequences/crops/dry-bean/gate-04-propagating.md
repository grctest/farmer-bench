# Gate 4 — Propagating (dry bean)

Verdict: **Partial (source-verified function).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Harvest/rotation, shared bins. |
| Handler | `rotationPathogenPressure` (`crop-quality.ts:1685`), `sclerotiniaDiseasePressure` (`pests.ts:569`), `binMixingSpoilageShare` (`drying.ts:314`). |
| Engine mutation | Rotation factor multiplies successor quality (`crop-quality.ts:672`); bin mixing share. |
| Scheduler/Night caller | Not traced. |
| Persisted state | `fieldHistory`, bin lots. |
| Observation/alert | Not traced. |
| Recovery | Fungicide window. |
| Buyer/disposal gate | Grade downgrade. |
| Ledger/NAV | Not traced. |
| Source symbol | `rotationPathogenPressure`, `sclerotiniaTimingGrade`. |
| Evidence class | source-verified. |

Dry bean and sunflower share the Sclerotinia host group, so a sunflower predecessor raises pressure
on dry bean.
