# Gate 4 — Propagating (sunflower)

Verdict: **Partial (source-verified function, caller chain not fully traced).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Harvest/rotation, shared bins. |
| Handler | `rotationPathogenPressure` (`src/farmbench/engine/crop-quality.ts:1685`), `sclerotiniaDiseasePressure` (`src/farmbench/engine/pests.ts:569`). |
| Engine mutation | Rotation factor multiplies successor quality (`crop-quality.ts:672`). |
| Scheduler/Night caller | Not traced. |
| Persisted state | `fieldHistory`, pathogen pressure. |
| Observation/alert | Not traced. |
| Recovery | Fungicide at the susceptible window (`sclerotiniaTimingGrade`). |
| Buyer/disposal gate | Grade downgrade at every outlet. |
| Ledger/NAV | Not traced. |
| Source symbol | `rotationPathogenPressure`, `sclerotiniaTimingGrade`. |
| Evidence class | source-verified. |

Sunflower and dry bean share a Sclerotinia host group; a preceding dry bean raises pressure on a
sunflower successor through the shared rotation-pathogen function.
