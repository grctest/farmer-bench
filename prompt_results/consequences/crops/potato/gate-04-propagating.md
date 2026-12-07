# Gate 4 — Propagating (potato)

Verdict: **Partial (source-verified function).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Harvest/rotation, shared cellar. |
| Handler | `rotationPathogenPressure` (`crop-quality.ts:1685`), `potatoBlightPressure` (`agronomy.ts:1487`), `binMixingSpoilageShare`. |
| Engine mutation | Rotation factor; blight pressure. |
| Scheduler/Night caller | Not traced. |
| Persisted state | `fieldHistory`, cellar lots. |
| Observation/alert | Not traced. |
| Recovery | Blight spray. |
| Buyer/disposal gate | Grade downgrade. |
| Ledger/NAV | Not traced. |
| Source symbol | `rotationPathogenPressure`, `potatoBlightPressure`. |
| Evidence class | source-verified. |

Potato shares a solanaceous host group; a tight rotation raises blight/PVY pressure.
